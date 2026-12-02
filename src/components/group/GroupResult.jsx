import { useState } from "react";
import { restaurants, groupDishes, surveyBuckets } from "../../groupData";
import { formatDuration } from "../../utils/groupMatch";
import DishPhoto from "./DishPhoto";

const dishById = new Map(groupDishes.map((d) => [d.id, d]));
const restaurantById = new Map(restaurants.map((r) => [r.id, r]));

function Survey({ onSubmit }) {
  const [without, setWithout] = useState(null);
  const [score, setScore] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ withoutDailyMeal: without, satisfaction: score });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <form className="group-survey" onSubmit={submit}>
      <h3>Deux questions rapides</h3>
      <div className="card-label">
        Sans DailyMeal, combien de temps auriez-vous mis pour choisir ?
        <div className="group-chips">
          {surveyBuckets.map((b) => (
            <button key={b.id} type="button" aria-pressed={without === b.id} className={`filter-btn ${without === b.id ? "active" : ""}`} onClick={() => setWithout(b.id)}>{b.label}</button>
          ))}
        </div>
      </div>
      <div className="card-label">
        Es-tu content du choix ?
        <div className="group-chips">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-pressed={score === n} className={`filter-btn ${score === n ? "active" : ""}`} onClick={() => setScore(n)}>{"★".repeat(n)}</button>
          ))}
        </div>
      </div>
      {error && <p className="group-error" role="alert">{error}</p>}
      <button className="modal-btn-primary" disabled={!without || !score || busy}>Envoyer</button>
    </form>
  );
}

// Same result on every screen: it is computed once by the server and frozen.
export default function GroupResult({ session, onSurvey, onOrder, onExit }) {
  const { result, me } = session;
  const winner = restaurantById.get(result.winner.restaurantId);
  const planB = result.planB && restaurantById.get(result.planB.restaurantId);
  const lines = result.assignments.map((a) => ({ ...a, dish: a.dishId ? dishById.get(a.dishId) : null }));
  const perPerson = result.total / result.votersCount;

  return (
    <section className="group-panel group-result">
      <p className="group-result-time">🎉 Décidé en <strong>{formatDuration(session.durationMs)}</strong></p>

      <div className="group-winner">
        <span className="group-winner-emoji">{winner.emoji}</span>
        <div>
          <h2>{winner.name}</h2>
          <p>{winner.tagline} · {result.winner.coverage} / {result.votersCount} ont craqué pour un plat ici</p>
        </div>
      </div>

      {result.weak && (
        <p className="group-banner">Personne n'a vraiment accroché à un restaurant : on a retenu celui qui a été le moins rejeté.</p>
      )}

      <ul className="group-lines">
        {lines.map((line) => (
          <li key={line.participantId} className="group-line">
            {line.dish ? <DishPhoto dish={line.dish} className="group-line-photo" /> : <div className="group-line-photo dish-photo--fallback"><span>🤷</span></div>}
            <div className="group-line-info">
              <strong>{line.name}{line.participantId === me?.id ? " (toi)" : ""}</strong>
              <span>
                {line.dish ? line.dish.name : "Aucun plat compatible avec son budget"}
                {line.kind === "suggestion" && <em className="group-suggestion" title="Rien liké ici : on propose le plat compatible le moins cher"> · suggestion</em>}
              </span>
            </div>
            <span className="group-line-price">{line.dish ? `€${line.dish.price.toFixed(2)}` : "—"}</span>
          </li>
        ))}
      </ul>

      <div className="group-total">
        <span>Total</span>
        <span>€{result.total.toFixed(2)} <small>(≈ €{perPerson.toFixed(2)} / pers.)</small></span>
      </div>

      {planB && <p className="group-planb">Plan B : {planB.emoji} {planB.name}</p>}

      <div className="modal-actions group-result-actions">
        <button className="modal-btn-secondary" onClick={onExit}>Nouvelle session</button>
        <button className="modal-btn-primary" onClick={() => onOrder(lines.filter((l) => l.dish).map((l) => l.dish))}>🛒 Commander ce panier</button>
      </div>

      {me && (me.survey ? <p className="group-thanks">Merci pour ta réponse ✓</p> : <Survey onSubmit={onSurvey} />)}
    </section>
  );
}
