import { useState } from "react";

// Dish photo with a gradient + emoji fallback when the file is missing or fails to load.
export default function DishPhoto({ dish, className = "" }) {
  const [broken, setBroken] = useState(false);
  if (broken || !dish.photo) {
    return (
      <div className={`dish-photo dish-photo--fallback ${className}`} role="img" aria-label={dish.name}>
        <span>{dish.emoji}</span>
      </div>
    );
  }
  return (
    <img
      className={`dish-photo ${className}`}
      src={`${import.meta.env.BASE_URL}${dish.photo}`}
      alt={dish.name}
      draggable={false}
      onError={() => setBroken(true)}
    />
  );
}
