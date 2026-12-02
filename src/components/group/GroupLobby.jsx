import { useState } from "react";
import { groupFetch, rememberParticipant } from "../../hooks/useGroupSession";

// Host screen: creates the session. The chrono starts server-side at creation.
export default function GroupLobby({ onCreated, onCancel }) {
  const [name, setName] = useState("");
  const [expected, setExpected] = useState(3);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function create(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { code, participantId } = await groupFetch("sessions", { method: "POST", body: { name, expected } });
      rememberParticipant(code, participantId);
      onCreated(code);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <section className="group-panel">
      <h2>🎲 On mange quoi ?</h2>
      <p className="group-lead">
        Chacun swipe des plats de son côté, DailyMeal trouve le restaurant qui contente tout le monde. Le chrono démarre dès que tu lances la session.
      </p>
      <form className="group-form" onSubmit={create}>
        <label className="card-label">
          Ton prénom
          <input className="card-input" value={name} maxLength={20} autoFocus onChange={(e) => setName(e.target.value)} placeholder="Alice" />
        </label>
        <div className="card-label">
          Combien êtes-vous ?
          <div className="group-chips" role="radiogroup" aria-label="Nombre de participants">
            {[2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={expected === n} className={`filter-btn ${expected === n ? "active" : ""}`} onClick={() => setExpected(n)}>
                {n}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="group-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="modal-btn-secondary" onClick={onCancel}>Retour au menu</button>
          <button className="modal-btn-primary" disabled={!name.trim() || busy}>Lancer la session</button>
        </div>
      </form>
    </section>
  );
}
