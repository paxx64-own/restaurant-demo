import { test } from "node:test";
import assert from "node:assert/strict";
import { createGroupStore, HttpError } from "./groupStore.js";

function setup() {
  let time = 1_000_000;
  const store = createGroupStore({ now: () => time, rng: () => 0.42 });
  return { store, tick: (ms) => (time += ms) };
}

const relaxed = { budget: 25, diet: "none", excludedCuisines: [] };

function startThreeFriends(store) {
  const host = store.createSession({ name: "Alice", expected: 3 });
  const bob = store.join(host.code, "Bob");
  const chloe = store.join(host.code, "Chloé");
  return { code: host.code, alice: host.participantId, bob: bob.participantId, chloe: chloe.participantId };
}

function swipeAll(store, code, pid, likeFirst = 3) {
  const { deck } = store.setCriteria(code, pid, relaxed);
  store.submitVotes(code, pid, { likes: deck.slice(0, likeFirst), dislikes: deck.slice(likeFirst) });
  return deck;
}

test("a session gets a 4-letter code and the host as first participant", () => {
  const { store } = setup();
  const { code, participantId } = store.createSession({ name: "Alice", expected: 3 });
  assert.match(code, /^[A-Z]{4}$/);
  const state = store.getState(code, participantId);
  assert.equal(state.isHost, true);
  assert.equal(state.participants.length, 1);
});

test("group size must be between 2 and 6", () => {
  const { store } = setup();
  assert.throws(() => store.createSession({ name: "A", expected: 1 }), HttpError);
  assert.throws(() => store.createSession({ name: "A", expected: 7 }), HttpError);
  assert.throws(() => store.createSession({ name: "  ", expected: 3 }), /Prénom/);
});

test("the result is computed only once everybody expected has voted, and is the same for all", () => {
  const { store, tick } = setup();
  const { code, alice, bob, chloe } = startThreeFriends(store);

  tick(30_000);
  swipeAll(store, code, alice);
  swipeAll(store, code, bob);
  assert.equal(store.getState(code, alice).status, "open");
  assert.equal(store.getState(code, alice).result, null);

  tick(60_000);
  swipeAll(store, code, chloe);

  const forAlice = store.getState(code, alice);
  const forBob = store.getState(code, bob);
  assert.equal(forAlice.status, "done");
  assert.equal(forAlice.durationMs, 90_000);
  assert.deepEqual(forAlice.result, forBob.result);
  assert.equal(forAlice.result.assignments.length, 3);
});

test("waiting: everybody voted but fewer people joined than expected keeps the session open", () => {
  const { store } = setup();
  const host = store.createSession({ name: "Alice", expected: 3 });
  swipeAll(store, host.code, host.participantId);
  assert.equal(store.getState(host.code, host.participantId).status, "open");
});

test("only the host can close early, and stragglers are left out of the result", () => {
  const { store } = setup();
  const { code, alice, bob, chloe } = startThreeFriends(store);
  swipeAll(store, code, alice);
  swipeAll(store, code, bob);

  assert.throws(() => store.close(code, bob), /hôte/);
  store.close(code, alice);

  const state = store.getState(code, chloe);
  assert.equal(state.status, "done");
  assert.equal(state.result.assignments.length, 2);
  assert.equal(state.result.votersCount, 2);
});

test("closing with nobody having voted is refused", () => {
  const { store } = setup();
  const host = store.createSession({ name: "Alice", expected: 2 });
  assert.throws(() => store.close(host.code, host.participantId), /voté/);
});

test("criteria that match no dish are refused with a helpful message", () => {
  const { store } = setup();
  const host = store.createSession({ name: "Alice", expected: 2 });
  const everything = ["japonais", "italien", "burger", "indien", "libanais", "thai", "mexicain", "healthy"];
  assert.throws(
    () => store.setCriteria(host.code, host.participantId, { budget: 10, diet: "none", excludedCuisines: everything }),
    (error) => error.status === 422,
  );
});

test("the deck respects the participant's budget and diet", () => {
  const { store } = setup();
  const host = store.createSession({ name: "Alice", expected: 2 });
  const { deck } = store.setCriteria(host.code, host.participantId, { budget: 10, diet: "veg", excludedCuisines: [] });
  assert.ok(deck.length > 0);
  const state = store.getState(host.code, host.participantId);
  assert.deepEqual(state.me.deck, deck);
});

test("votes for dishes outside the deck are rejected; double votes too", () => {
  const { store } = setup();
  const host = store.createSession({ name: "Alice", expected: 2 });
  const { deck } = store.setCriteria(host.code, host.participantId, relaxed);
  assert.throws(() => store.submitVotes(host.code, host.participantId, { likes: [99999], dislikes: [] }), /invalides/);
  store.submitVotes(host.code, host.participantId, { likes: deck.slice(0, 2), dislikes: deck.slice(2) });
  assert.throws(() => store.submitVotes(host.code, host.participantId, { likes: [], dislikes: deck }), /déjà voté/);
});

test("an unknown participant or session is refused", () => {
  const { store } = setup();
  const host = store.createSession({ name: "Alice", expected: 2 });
  assert.throws(() => store.getState("ZZZZ", null), (e) => e.status === 404);
  assert.throws(() => store.setCriteria(host.code, "nope", relaxed), (e) => e.status === 403);
});

test("survey and stats: the median decision time is compared with the declared time without DailyMeal", () => {
  const { store, tick } = setup();
  const { code, alice, bob } = startThreeFriends(store);
  swipeAll(store, code, alice);
  tick(120_000);
  swipeAll(store, code, bob);
  store.close(code, alice);

  assert.throws(() => store.submitSurvey(code, alice, { withoutDailyMeal: "nope", satisfaction: 4 }), /invalides/);
  store.submitSurvey(code, alice, { withoutDailyMeal: "10-20", satisfaction: 4 });
  store.submitSurvey(code, bob, { withoutDailyMeal: "5-10", satisfaction: 5 });

  const { totals, sessions } = store.getStats();
  assert.equal(totals.completed, 1);
  assert.equal(totals.medianDurationMs, 120_000);
  assert.equal(totals.medianWithoutMs, 11.25 * 60_000); // median of 7.5 and 15 minutes
  assert.equal(totals.meanSatisfaction, 4.5);
  assert.equal(sessions[0].participants.find((p) => p.name === "Alice").survey.satisfaction, 4);
});

test("a survey is refused until the result is known", () => {
  const { store } = setup();
  const host = store.createSession({ name: "Alice", expected: 2 });
  assert.throws(() => store.submitSurvey(host.code, host.participantId, { withoutDailyMeal: "lt5", satisfaction: 3 }), /pas encore/);
});
