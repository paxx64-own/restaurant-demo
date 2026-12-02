// Pure logic for the "On mange quoi ?" group match.
// Shared by the browser (deck preparation, formatting) and by the dev-server API (final match).

export const DECK_SIZE = 16;
export const DISHES_PER_RESTAURANT = 2;

/** True when a dish respects one participant's budget / diet / excluded cuisines. */
export function isDishCompatible(dish, restaurant, criteria, { ignoreExcluded = false } = {}) {
  const { budget = Infinity, diet = "none", excludedCuisines = [] } = criteria;
  if (dish.price > budget) return false;
  if (diet === "veg" && !dish.tags.includes("veg")) return false;
  if (diet === "nopork" && dish.tags.includes("pork")) return false;
  if (!ignoreExcluded && excludedCuisines.includes(restaurant.cuisine)) return false;
  return true;
}

function shuffle(items, rng) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds the list of dish ids one participant will swipe.
 * Balanced: up to 2 dishes per eligible restaurant first, then filled with the remaining
 * eligible dishes, so no restaurant drowns the others. Shuffled at the end.
 */
export function buildDeck(dishes, restaurants, criteria, { size = DECK_SIZE, rng = Math.random } = {}) {
  const restaurantById = new Map(restaurants.map((r) => [r.id, r]));
  const eligible = dishes.filter((d) => isDishCompatible(d, restaurantById.get(d.restaurantId), criteria));

  const byRestaurant = new Map();
  for (const dish of shuffle(eligible, rng)) {
    if (!byRestaurant.has(dish.restaurantId)) byRestaurant.set(dish.restaurantId, []);
    byRestaurant.get(dish.restaurantId).push(dish);
  }

  const picked = [];
  const leftovers = [];
  for (const list of byRestaurant.values()) {
    picked.push(...list.slice(0, DISHES_PER_RESTAURANT));
    leftovers.push(...list.slice(DISHES_PER_RESTAURANT));
  }

  const balanced = shuffle(picked, rng);
  const deck = balanced.length >= size ? balanced.slice(0, size) : [...balanced, ...shuffle(leftovers, rng)].slice(0, size);
  return shuffle(deck, rng).map((d) => d.id);
}

/**
 * Computes the group result.
 * participants: [{ id, name, criteria, likes: [dishId], dislikes: [dishId] }] (only people who voted)
 * Ranking: coverage (people with at least one liked dish there), then total likes, then fewest rejects.
 */
export function computeMatch({ participants, dishes, restaurants }) {
  const dishById = new Map(dishes.map((d) => [d.id, d]));
  const restaurantById = new Map(restaurants.map((r) => [r.id, r]));

  const likedAt = (participant, restaurantId) =>
    participant.likes
      .map((id) => dishById.get(id))
      .filter((d) => d && d.restaurantId === restaurantId && d.price <= (participant.criteria.budget ?? Infinity));

  const ranking = restaurants.map((restaurant, order) => {
    let coverage = 0;
    let likes = 0;
    let rejects = 0;
    for (const p of participants) {
      const liked = likedAt(p, restaurant.id);
      if (liked.length > 0) coverage += 1;
      likes += liked.length;
      rejects += p.dislikes.filter((id) => dishById.get(id)?.restaurantId === restaurant.id).length;
    }
    return { restaurantId: restaurant.id, coverage, likes, rejects, order };
  });

  ranking.sort(
    (a, b) => b.coverage - a.coverage || b.likes - a.likes || a.rejects - b.rejects || a.order - b.order,
  );

  const winner = ranking[0];
  const planB = ranking[1] ?? null;
  const winningRestaurant = restaurantById.get(winner.restaurantId);

  const assignments = participants.map((p) => {
    const liked = likedAt(p, winner.restaurantId);
    if (liked.length > 0) return { participantId: p.id, dishId: liked[0].id, kind: "liked" };
    const fallback = dishes
      .filter((d) => d.restaurantId === winner.restaurantId && isDishCompatible(d, winningRestaurant, p.criteria, { ignoreExcluded: true }))
      .sort((a, b) => a.price - b.price)[0];
    return fallback
      ? { participantId: p.id, dishId: fallback.id, kind: "suggestion" }
      : { participantId: p.id, dishId: null, kind: "none" };
  });

  const total = assignments.reduce((sum, a) => sum + (a.dishId ? dishById.get(a.dishId).price : 0), 0);

  return {
    winner,
    planB,
    assignments,
    total: Math.round(total * 100) / 100,
    weak: winner.coverage === 0,
  };
}

export function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** 134000 -> "2 min 14 s", 45000 -> "45 s" */
export function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes} min ${String(seconds).padStart(2, "0")} s` : `${seconds} s`;
}
