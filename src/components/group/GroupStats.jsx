import { useEffect, useState } from "react";
import { restaurants, surveyBuckets } from "../../groupData";
import { formatDuration } from "../../utils/groupMatch";
import { groupFetch } from "../../hooks/useGroupSession";

const restaurantById = new Map(restaurants.map((r) => [r.id, r]));
const bucketLabel = new Map(surveyBuckets.map((b) => [b.id, b.label]));

// Test dashboard: is deciding with DailyMeal faster than what people say they usually need?
export default function GroupStats({ onExit }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let timer;
    let cancelled = false;
    async function load() {
      try {
        setStats(await groupFetch("stats"));
        setError(null);
      } catch (e) {
        setError(e.message);
      }
      if (!cancelled) timer = setTimeout(load, 5000);
    }
    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  if (!stats) {
    return <section className="group-panel group-panel--center">{error ? <p className="group-error">{error}</p> : <div className="spinner" />}</section>;
  }

  const { totals, sessions } = stats;
  const gain = totals.medianDurationMs != null && totals.medianWithoutMs ? 1 - totals.medianDurationMs / totals.medianWithoutMs : null;

  return (
    <section className="group-panel group-panel--wide">
      <h2>📊 Résultats du test</h2>
      <div className="group-kpis">
        <div className="group-kpi"><span>Sessions terminées</span><strong>{totals.completed} / {totals.sessions}</strong></div>
        <div className="group-kpi"><span>Temps médian avec DailyMeal</span><strong>{totals.medianDurationMs != null ? formatDuration(totals.medianDurationMs) : "—"}</strong></div>
        <div className="group-kpi"><span>Temps médian déclaré sans</span><strong>{totals.medianWithoutMs != null ? formatDuration(totals.medianWithoutMs) : "—"}</strong></div>
        <div className="group-kpi group-kpi--accent"><span>Gain de temps</span><strong>{gain != null ? `${Math.round(gain * 100)} %` : "—"}</strong></div>
        <div className="group-kpi"><span>Satisfaction moyenne</span><strong>{totals.meanSatisfaction != null ? `${totals.meanSatisfaction.toFixed(1)} / 5` : "—"}</strong></div>
      </div>
      <p className="group-lead">Les temps « sans » sont des fourchettes déclarées (milieu de la fourchette), à lire comme un ordre de grandeur. {totals.surveyCount} réponse(s) au sondage.</p>

      <div className="group-table-wrap">
        <table className="group-table">
          <thead>
            <tr><th>Code</th><th>Statut</th><th>Groupe</th><th>Temps total</th><th>Restaurant</th><th>Swipe par personne</th><th>« Sans DailyMeal »</th></tr>
          </thead>
          <tbody>
            {sessions.length === 0 && <tr><td colSpan="7">Aucune session pour l'instant.</td></tr>}
            {sessions.map((s) => (
              <tr key={s.code}>
                <td>{s.code}</td>
                <td>{s.status === "done" ? "Terminée" : "En cours"}</td>
                <td>{s.participants.filter((p) => p.voted).length} / {s.expected}</td>
                <td>{s.durationMs != null ? formatDuration(s.durationMs) : "…"}</td>
                <td>{s.winner ? `${restaurantById.get(s.winner).emoji} ${restaurantById.get(s.winner).name}` : "—"}</td>
                <td>{s.participants.filter((p) => p.swipeMs != null).map((p) => `${p.name} ${formatDuration(p.swipeMs)}`).join(", ") || "—"}</td>
                <td>{s.participants.filter((p) => p.survey).map((p) => `${p.name} : ${bucketLabel.get(p.survey.withoutDailyMeal)}`).join(" · ") || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="modal-btn-secondary" onClick={onExit}>Retour au menu</button>
    </section>
  );
}
