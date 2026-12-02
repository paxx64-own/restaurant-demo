import { useEffect, useMemo, useRef, useState } from "react";import { restaurants, groupDishes, diets, budgets } from "../../groupData";
import { formatDuration } from "../../utils/groupMatch";
import { groupFetch, useGroupSession } from "../../hooks/useGroupSession";
import SwipeDeck from "./SwipeDeck";
import GroupResult from "./GroupResult";

const dishById = new Map(groupDishes.map((d) => [d.id, d]));

function Timer({ session, clockOffset }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (session.status === "done") return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [session.status]);
  // Server clock, so every participant's chrono agrees with the final "Décidé en…".
  const elapsed = session.durationMs ?? Math.max(0, now + clockOffset - session.startedAt);
  return (
    <div className={`group-timer ${session.status === "done" ? "group-timer--done" : ""}`}>
      <span>⏱ {formatDuration(elapsed)}</span>
      <span className="group-timer-code">Session {session.code}</span>
    </div>
  );
}

function InviteLink({ code }) {
  const inputRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [lanHost, setLanHost] = useState(null);
  const onLocalhost = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

  // Opened via localhost? Friends can't reach that: share this machine's network address instead.
  useEffect(() => {
    if (!onLocalhost) return;
    groupFetch("info").then(({ addresses }) => setLanHost(addresses[0] ?? null)).catch(() => {});
  }, [onLocalhost]);

  const origin = lanHost ? `${window.location.protocol}//${lanHost}${window.location.port ? `:${window.location.port}` : ""}` : window.location.origin;
  const link = `${origin}${import.meta.env.BASE_URL}?group=${code}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard API needs https or localhost: fall back to selecting the text
      inputRef.current?.select();
    }
  }

  return (
    <div className="group-invite">
      <span className="group-invite-label">Lien à partager aux autres</span>
      <div className="group-invite-row">
        <input ref={inputRef} className="card-input" readOnly value={link} onFocus={(e) => e.target.select()} />
        <button type="button" className="modal-btn-secondary" onClick={copy}>{copied ? "Copié ✓" : "Copier"}</button>
      </div>
    </div>
  );
}

function JoinForm({ code, onJoin }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onJoin(name);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <section className="group-panel">
      <h2>🎲 Rejoins la session {code}</h2>
      <p className="group-lead">Tes amis choisissent un repas ensemble. Donne ton prénom, puis swipe quelques plats.</p>
      <form className="group-form" onSubmit={submit}>
        <label className="card-label">
          Ton prénom
          <input className="card-input" value={name} maxLength={20} autoFocus onChange={(e) => setName(e.target.value)} />
        </label>
        {error && <p className="group-error" role="alert">{error}</p>}
        <button className="modal-btn-primary modal-btn-full" disabled={!name.trim() || busy}>Rejoindre</button>
      </form>
    </section>
  );
}

function CriteriaForm({ onSubmit }) {
  const [budget, setBudget] = useState(15);
  const [diet, setDiet] = useState("none");
  const [excluded, setExcluded] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const toggle = (cuisine) => setExcluded((list) => (list.includes(cuisine) ? list.filter((c) => c !== cuisine) : [...list, cuisine]));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ budget, diet, excludedCuisines: excluded });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <section className="group-panel">
      <h2>Tes critères</h2>
      <p className="group-lead">10 secondes, pas plus : on ne te montrera que des plats qui te conviennent.</p>
      <form className="group-form" onSubmit={submit}>
        <div className="card-label">
          Budget max par plat
          <div className="group-chips">
            {budgets.map((b) => (
              <button key={b} type="button" aria-pressed={budget === b} className={`filter-btn ${budget === b ? "active" : ""}`} onClick={() => setBudget(b)}>{b} €</button>
            ))}
          </div>
        </div>
        <div className="card-label">
          Régime
          <div className="group-chips">
            {diets.map((d) => (
              <button key={d.id} type="button" aria-pressed={diet === d.id} className={`filter-btn ${diet === d.id ? "active" : ""}`} onClick={() => setDiet(d.id)}>{d.label}</button>
            ))}
          </div>
        </div>
        <div className="card-label">
          Pas envie de…
          <div className="group-chips">
            {restaurants.map((r) => (
              <button key={r.id} type="button" aria-pressed={excluded.includes(r.cuisine)} className={`filter-btn ${excluded.includes(r.cuisine) ? "active active--no" : ""}`} onClick={() => toggle(r.cuisine)}>
                {r.emoji} {r.cuisineLabel}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="group-error" role="alert">{error}</p>}
        <button className="modal-btn-primary modal-btn-full" disabled={busy}>C'est parti, je swipe !</button>
      </form>
    </section>
  );
}

function Waiting({ session, onClose }) {
  const voted = session.participants.filter((p) => p.voted).length;
  const missing = Math.max(0, session.expected - session.participants.length);
  return (
    <section className="group-panel">
      <h2>Tes choix sont envoyés ✓</h2>
      <p className="group-lead">{voted} / {session.expected} ont voté. Le résultat s'affichera tout seul chez tout le monde.</p>
      <ul className="group-people">
        {session.participants.map((p) => (
          <li key={p.id}>
            <span>{p.name}{p.id === session.me.id ? " (toi)" : ""}</span>
            <span className={p.voted ? "group-state group-state--ok" : "group-state"}>
              {p.voted ? "✓ a voté" : p.ready ? "⏳ swipe…" : "⏳ choisit ses critères…"}
            </span>
          </li>
        ))}
        {missing > 0 && <li className="group-people-missing">{missing} personne{missing > 1 ? "s" : ""} pas encore arrivée{missing > 1 ? "s" : ""}</li>}
      </ul>
      <InviteLink code={session.code} />
      {session.isHost && (
        <button className="modal-btn-secondary modal-btn-full" disabled={voted === 0} onClick={onClose}>
          Terminer sans les retardataires
        </button>
      )}
    </section>
  );
}

export default function GroupFlow({ code, onExit, onOrder }) {
  const group = useGroupSession(code);
  const { session } = group;
  // The polled state is a new object every 2 s: key on the deck's content so the swipe cards stay stable.
  const deckKey = session?.me?.deck?.join(",");
  const deck = useMemo(() => deckKey?.split(",").map((id) => dishById.get(Number(id))).filter(Boolean), [deckKey]);

  const { me: currentMe, status } = session ?? {};
  const phase = !session ? "loading" : !currentMe ? "join" : status === "done" ? "result" : !currentMe.criteria ? "criteria" : !currentMe.voted ? "swipe" : "wait";
  // Each step starts at the top of the page (the previous form may have been scrolled).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase]);

  if (group.missing) {
    return (
      <section className="group-panel group-panel--center">
        <h2>Session introuvable</h2>
        <p className="group-lead">Le code « {code} » n'existe pas (ou le serveur a été redémarré).</p>
        <button className="modal-btn-primary" onClick={onExit}>Retour</button>
      </section>
    );
  }
  if (!session) {
    return (
      <section className="group-panel group-panel--center">
        {group.error ? <p className="group-error" role="alert">{group.error}</p> : <div className="spinner" />}
      </section>
    );
  }

  const { me } = session;
  let body;
  if (!me) {
    body = session.status === "done"
      ? (
        <section className="group-panel group-panel--center">
          <h2>Cette session est terminée</h2>
          <button className="modal-btn-primary" onClick={onExit}>Retour</button>
        </section>
      )
      : <JoinForm code={code} onJoin={group.join} />;
  } else if (session.status === "done") {
    body = <GroupResult session={session} onSurvey={group.submitSurvey} onOrder={onOrder} onExit={onExit} />;
  } else if (!me.criteria) {
    body = (
      <>
        <CriteriaForm onSubmit={group.setCriteria} />
        {session.isHost && <div className="group-panel group-panel--flat"><InviteLink code={session.code} /></div>}
      </>
    );
  } else if (!me.voted) {
    body = <SwipeDeck dishes={deck} onFinish={group.submitVotes} />;
  } else {
    body = <Waiting session={session} onClose={group.close} />;
  }

  return (
    <div className="group">
      {me && <Timer session={session} clockOffset={group.clockOffset} />}
      {body}
    </div>
  );
}
