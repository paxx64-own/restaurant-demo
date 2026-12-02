import { useCallback, useEffect, useRef, useState } from "react";
import { restaurants } from "../../groupData";
import DishPhoto from "./DishPhoto";

const TAG_LABELS = { veg: "🌱 Végé", spicy: "🌶️ Épicé", pork: "🐷 Porc" };
const restaurantById = new Map(restaurants.map((r) => [r.id, r]));
const SWIPE_THRESHOLD = 110;
const EXIT_MS = 200;

// One card at a time: ❤️ / ✖ buttons, mouse or touch drag, ← / → keys.
export default function SwipeDeck({ dishes, onFinish }) {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(null); // "like" | "dislike" while the card flies out
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [sendState, setSendState] = useState("swiping"); // swiping | sending | error
  const [sendError, setSendError] = useState(null);
  const votes = useRef({ likes: [], dislikes: [] });
  const startX = useRef(0);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Warm the cache for the next cards so the swipe never waits on an image.
  useEffect(() => {
    dishes.slice(index + 1, index + 3).forEach((d) => {
      if (d.photo) new Image().src = `${import.meta.env.BASE_URL}${d.photo}`;
    });
  }, [dishes, index]);

  const send = useCallback(async () => {
    setSendState("sending");
    try {
      await onFinish(votes.current);
    } catch (e) {
      setSendError(e.message);
      setSendState("error");
    }
  }, [onFinish]);

  const decide = useCallback(
    (choice) => {
      if (leaving || sendState !== "swiping") return;
      const dish = dishes[index];
      setLeaving(choice);
      timer.current = setTimeout(() => {
        const key = choice === "like" ? "likes" : "dislikes";
        votes.current = { ...votes.current, [key]: [...votes.current[key], dish.id] };
        setLeaving(null);
        setDragX(0);
        if (index + 1 >= dishes.length) send();
        else setIndex(index + 1);
      }, EXIT_MS);
    },
    [dishes, index, leaving, sendState, send],
  );

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "ArrowRight") decide("like");
      if (e.key === "ArrowLeft") decide("dislike");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [decide]);

  if (sendState !== "swiping") {
    return (
      <section className="group-panel group-panel--center">
        {sendState === "sending" ? (
          <>
            <div className="spinner" />
            <p className="processing-title">Envoi de tes choix…</p>
          </>
        ) : (
          <>
            <p className="group-error" role="alert">{sendError}</p>
            <button className="modal-btn-primary" onClick={send}>Réessayer</button>
          </>
        )}
      </section>
    );
  }

  const dish = dishes[index];
  const restaurant = restaurantById.get(dish.restaurantId);
  const direction = leaving ?? (dragX > 40 ? "like" : dragX < -40 ? "dislike" : null);
  const exitX = leaving === "like" ? 700 : -700;
  const x = leaving ? exitX : dragX;
  const cardStyle = {
    transform: `translateX(${x}px) rotate(${x / 22}deg)`,
    opacity: leaving ? 0 : 1,
    transition: dragging ? "none" : `transform ${EXIT_MS}ms ease-out, opacity ${EXIT_MS}ms ease-out`,
  };

  function onPointerDown(e) {
    if (leaving) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startX.current = e.clientX;
    setDragging(true);
  }
  function onPointerMove(e) {
    if (dragging) setDragX(e.clientX - startX.current);
  }
  function onPointerUp() {
    if (!dragging) return;
    setDragging(false);
    if (dragX > SWIPE_THRESHOLD) decide("like");
    else if (dragX < -SWIPE_THRESHOLD) decide("dislike");
    else setDragX(0);
  }

  return (
    <section className="swipe">
      <div className="swipe-progress" aria-label={`Plat ${index + 1} sur ${dishes.length}`}>
        <div className="swipe-progress-bar" style={{ width: `${(index / dishes.length) * 100}%` }} />
      </div>
      <p className="swipe-count">{index + 1} / {dishes.length}</p>

      <div className="swipe-stack">
        {dishes[index + 1] && <div className="swipe-card swipe-card--behind" aria-hidden="true" />}
        <article
          key={dish.id}
          className="swipe-card"
          style={cardStyle}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <DishPhoto dish={dish} className="swipe-photo" />
          <span className={`swipe-stamp swipe-stamp--like ${direction === "like" ? "is-on" : ""}`}>J'AIME</span>
          <span className={`swipe-stamp swipe-stamp--nope ${direction === "dislike" ? "is-on" : ""}`}>NON</span>
          <div className="swipe-info">
            <div className="swipe-title-row">
              <h3>{dish.name}</h3>
              <span className="dish-price">€{dish.price.toFixed(2)}</span>
            </div>
            <p className="swipe-restaurant">{restaurant.emoji} {restaurant.name} · {restaurant.cuisineLabel}</p>
            <p className="swipe-desc">{dish.description}</p>
            {dish.tags.length > 0 && (
              <div className="swipe-tags">
                {dish.tags.map((t) => <span key={t} className="swipe-tag">{TAG_LABELS[t]}</span>)}
              </div>
            )}
          </div>
        </article>
      </div>

      <div className="swipe-actions">
        <button className="swipe-btn swipe-btn--nope" aria-label="Je passe" onClick={() => decide("dislike")}>✖</button>
        <button className="swipe-btn swipe-btn--like" aria-label="J'aime" onClick={() => decide("like")}>❤️</button>
      </div>
      <p className="swipe-hint">Glisse la carte ou utilise les flèches ← →</p>
    </section>
  );
}
