// In-memory store for "On mange quoi ?" group sessions. No HTTP in here: groupApi.js wraps it.
import { randomUUID, randomInt } from "node:crypto";
import { restaurants, groupDishes, budgets, diets, surveyBuckets } from "../src/groupData.js";
import { buildDeck, computeMatch, median } from "../src/utils/groupMatch.js";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I / O to avoid confusion with 1 / 0
const MAX_NAME = 20;
const cuisines = new Set(restaurants.map((r) => r.cuisine));
const dietIds = new Set(diets.map((d) => d.id));
const bucketById = new Map(surveyBuckets.map((b) => [b.id, b]));

function cleanName(value) {
  const name = String(value ?? "").trim().slice(0, MAX_NAME);
  if (!name) throw new HttpError(400, "Prénom obligatoire");
  return name;
}

export function createGroupStore({ initial = {}, onChange = () => {}, now = () => Date.now(), rng = Math.random } = {}) {
  const sessions = new Map(Object.entries(initial));

  const save = () => onChange(Object.fromEntries(sessions));

  function newCode() {
    for (let attempt = 0; attempt < 50; attempt++) {
      const code = Array.from({ length: 4 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");
      if (!sessions.has(code)) return code;
    }
    throw new HttpError(500, "Impossible de générer un code");
  }

  function getSession(code) {
    const session = sessions.get(String(code ?? "").toUpperCase());
    if (!session) throw new HttpError(404, "Session introuvable");
    return session;
  }

  function getParticipant(session, pid) {
    const participant = session.participants.find((p) => p.id === pid);
    if (!participant) throw new HttpError(403, "Participant inconnu pour cette session");
    return participant;
  }

  function finish(session) {
    const voters = session.participants.filter((p) => p.votedAt);
    if (voters.length === 0) throw new HttpError(409, "Personne n'a encore voté");
    const match = computeMatch({
      participants: voters.map((p) => ({ id: p.id, name: p.name, criteria: p.criteria, likes: p.likes, dislikes: p.dislikes })),
      dishes: groupDishes,
      restaurants,
    });
    session.status = "done";
    session.closedAt = now();
    session.result = { ...match, votersCount: voters.length };
  }

  function createSession({ name, expected }) {
    const hostName = cleanName(name);
    const count = Number(expected);
    if (!Number.isInteger(count) || count < 2 || count > 6) throw new HttpError(400, "Le groupe doit compter de 2 à 6 personnes");
    const code = newCode();
    const host = { id: randomUUID(), name: hostName, joinedAt: now(), criteria: null, deck: null, likes: [], dislikes: [], votedAt: null, swipeStartedAt: null, swipeMs: null, survey: null };
    sessions.set(code, { code, createdAt: now(), startedAt: now(), expected: count, hostId: host.id, status: "open", closedAt: null, result: null, participants: [host] });
    save();
    return { code, participantId: host.id };
  }

  function join(code, name) {
    const session = getSession(code);
    if (session.status === "done") throw new HttpError(409, "Cette session est terminée");
    if (session.participants.length >= 6) throw new HttpError(409, "Le groupe est complet");
    const participant = { id: randomUUID(), name: cleanName(name), joinedAt: now(), criteria: null, deck: null, likes: [], dislikes: [], votedAt: null, swipeStartedAt: null, swipeMs: null, survey: null };
    session.participants.push(participant);
    save();
    return { code: session.code, participantId: participant.id };
  }

  function setCriteria(code, pid, input) {
    const session = getSession(code);
    const participant = getParticipant(session, pid);
    if (session.status === "done") throw new HttpError(409, "Cette session est terminée");
    if (participant.votedAt) throw new HttpError(409, "Tu as déjà voté");
    const budget = Number(input?.budget);
    if (!budgets.includes(budget)) throw new HttpError(400, "Budget invalide");
    if (!dietIds.has(input?.diet)) throw new HttpError(400, "Régime invalide");
    const excludedCuisines = Array.isArray(input?.excludedCuisines) ? input.excludedCuisines.filter((c) => cuisines.has(c)) : [];
    const criteria = { budget, diet: input.diet, excludedCuisines };
    const deck = buildDeck(groupDishes, restaurants, criteria, { rng });
    if (deck.length === 0) throw new HttpError(422, "Aucun plat ne correspond à ces critères : élargis le budget ou retire une exclusion");
    participant.criteria = criteria;
    participant.deck = deck;
    participant.swipeStartedAt = now();
    save();
    return { deck };
  }

  function submitVotes(code, pid, { likes, dislikes }) {
    const session = getSession(code);
    const participant = getParticipant(session, pid);
    if (session.status === "done") throw new HttpError(409, "Cette session est terminée");
    if (!participant.deck) throw new HttpError(409, "Choisis d'abord tes critères");
    if (participant.votedAt) throw new HttpError(409, "Tu as déjà voté");
    const inDeck = new Set(participant.deck);
    const valid = (list) => Array.isArray(list) && list.every((id) => inDeck.has(id));
    if (!valid(likes) || !valid(dislikes)) throw new HttpError(400, "Votes invalides");
    participant.likes = [...new Set(likes)];
    participant.dislikes = [...new Set(dislikes)];
    participant.votedAt = now();
    participant.swipeMs = participant.votedAt - participant.swipeStartedAt;
    const everyoneVoted = session.participants.every((p) => p.votedAt);
    if (everyoneVoted && session.participants.length >= session.expected) finish(session);
    save();
  }

  function close(code, pid) {
    const session = getSession(code);
    const participant = getParticipant(session, pid);
    if (participant.id !== session.hostId) throw new HttpError(403, "Seul l'hôte peut terminer la session");
    if (session.status === "done") return;
    finish(session);
    save();
  }

  function submitSurvey(code, pid, { withoutDailyMeal, satisfaction }) {
    const session = getSession(code);
    const participant = getParticipant(session, pid);
    if (session.status !== "done") throw new HttpError(409, "Le résultat n'est pas encore connu");
    const score = Number(satisfaction);
    if (!bucketById.has(withoutDailyMeal) || !Number.isInteger(score) || score < 1 || score > 5) throw new HttpError(400, "Réponses invalides");
    participant.survey = { withoutDailyMeal, satisfaction: score };
    save();
  }

  function getState(code, pid) {
    const session = getSession(code);
    const me = session.participants.find((p) => p.id === pid) ?? null;
    const nameById = new Map(session.participants.map((p) => [p.id, p.name]));
    return {
      code: session.code,
      status: session.status,
      expected: session.expected,
      startedAt: session.startedAt,
      closedAt: session.closedAt,
      durationMs: session.closedAt ? session.closedAt - session.startedAt : null,
      serverNow: now(),
      isHost: me?.id === session.hostId,
      participants: session.participants.map((p) => ({ id: p.id, name: p.name, ready: Boolean(p.deck), voted: Boolean(p.votedAt) })),
      me: me && { id: me.id, name: me.name, criteria: me.criteria, deck: me.deck, voted: Boolean(me.votedAt), survey: me.survey },
      result: session.result && {
        ...session.result,
        assignments: session.result.assignments.map((a) => ({ ...a, name: nameById.get(a.participantId) ?? "?" })),
      },
    };
  }

  function getStats() {
    const list = [...sessions.values()].sort((a, b) => b.createdAt - a.createdAt);
    const summaries = list.map((s) => ({
      code: s.code,
      createdAt: s.createdAt,
      status: s.status,
      expected: s.expected,
      participants: s.participants.map((p) => ({ name: p.name, swipeMs: p.swipeMs, voted: Boolean(p.votedAt), survey: p.survey })),
      durationMs: s.closedAt ? s.closedAt - s.startedAt : null,
      winner: s.result?.winner.restaurantId ?? null,
      weak: s.result?.weak ?? false,
    }));
    const doneDurations = summaries.filter((s) => s.durationMs != null).map((s) => s.durationMs);
    const surveys = list.flatMap((s) => s.participants.map((p) => p.survey).filter(Boolean));
    const withoutMinutes = surveys.map((sv) => bucketById.get(sv.withoutDailyMeal).minutes);
    return {
      sessions: summaries,
      totals: {
        sessions: summaries.length,
        completed: doneDurations.length,
        medianDurationMs: median(doneDurations),
        medianWithoutMs: withoutMinutes.length ? median(withoutMinutes) * 60000 : null,
        meanSatisfaction: surveys.length ? surveys.reduce((sum, sv) => sum + sv.satisfaction, 0) / surveys.length : null,
        surveyCount: surveys.length,
      },
    };
  }

  return { createSession, join, setCriteria, submitVotes, close, submitSurvey, getState, getStats };
}
