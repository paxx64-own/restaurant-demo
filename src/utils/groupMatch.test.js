import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDeck, computeMatch, formatDuration, isDishCompatible, median } from "./groupMatch.js";

const restaurants = [
  { id: "pizza", cuisine: "italien" },
  { id: "sushi", cuisine: "japonais" },
  { id: "burger", cuisine: "burger" },
];

const dishes = [
  { id: 1, restaurantId: "pizza", price: 11, tags: ["veg"] },
  { id: 2, restaurantId: "pizza", price: 13, tags: ["pork"] },
  { id: 3, restaurantId: "pizza", price: 9, tags: ["veg"] },
  { id: 4, restaurantId: "sushi", price: 14, tags: [] },
  { id: 5, restaurantId: "sushi", price: 9, tags: ["veg"] },
  { id: 6, restaurantId: "burger", price: 12, tags: ["pork"] },
  { id: 7, restaurantId: "burger", price: 10, tags: [] },
];

const open = { budget: 20, diet: "none", excludedCuisines: [] };
const person = (id, likes, dislikes = [], criteria = open) => ({ id, name: id, criteria, likes, dislikes });

test("budget, diet and excluded cuisines filter dishes", () => {
  const pizza = restaurants[0];
  assert.equal(isDishCompatible(dishes[1], pizza, { ...open, budget: 12 }), false);
  assert.equal(isDishCompatible(dishes[1], pizza, { ...open, diet: "nopork" }), false);
  assert.equal(isDishCompatible(dishes[1], pizza, { ...open, diet: "veg" }), false);
  assert.equal(isDishCompatible(dishes[0], pizza, { ...open, diet: "veg" }), true);
  assert.equal(isDishCompatible(dishes[0], pizza, { ...open, excludedCuisines: ["italien"] }), false);
});

test("the deck never contains a dish the participant cannot eat", () => {
  const criteria = { budget: 10, diet: "veg", excludedCuisines: ["burger"] };
  const deck = buildDeck(dishes, restaurants, criteria);
  assert.deepEqual([...deck].sort(), [3, 5]);
});

test("the deck is balanced: at most 2 dishes per restaurant before filling", () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ id: 100 + i, restaurantId: "pizza", price: 8, tags: [] }))
    .concat(dishes.filter((d) => d.restaurantId !== "pizza"));
  const deck = buildDeck(many, restaurants, open, { size: 6 });
  const pizzaCount = deck.filter((id) => id >= 100).length;
  assert.equal(deck.length, 6);
  assert.ok(pizzaCount <= 2, `expected at most 2 pizza dishes, got ${pizzaCount}`);
});

test("the restaurant liked by the most people wins, not the one with the most likes", () => {
  // Alice likes 2 sushi dishes, but Bob and Chloé both like the pizza.
  const result = computeMatch({
    participants: [person("alice", [4, 5]), person("bob", [1]), person("chloe", [3])],
    dishes,
    restaurants,
  });
  assert.equal(result.winner.restaurantId, "pizza");
  assert.equal(result.winner.coverage, 2);
  assert.equal(result.planB.restaurantId, "sushi");
});

test("each person gets a dish they liked when the winner has one", () => {
  const result = computeMatch({
    participants: [person("bob", [1]), person("chloe", [3])],
    dishes,
    restaurants,
  });
  assert.deepEqual(
    result.assignments.map((a) => [a.participantId, a.dishId, a.kind]),
    [["bob", 1, "liked"], ["chloe", 3, "liked"]],
  );
  assert.equal(result.total, 20);
});

test("a person with no like there gets the cheapest compatible dish, marked as a suggestion", () => {
  const vegan = { budget: 20, diet: "veg", excludedCuisines: [] };
  const result = computeMatch({
    participants: [person("bob", [1]), person("dana", [], [], vegan)],
    dishes,
    restaurants,
  });
  const dana = result.assignments.find((a) => a.participantId === "dana");
  assert.equal(dana.kind, "suggestion");
  assert.equal(dana.dishId, 3); // cheapest vegetarian pizza (9 €)
});

test("a suggestion respects the budget; nobody gets a dish they cannot afford", () => {
  const broke = { budget: 5, diet: "none", excludedCuisines: [] };
  const result = computeMatch({
    participants: [person("bob", [1]), person("eli", [], [], broke)],
    dishes,
    restaurants,
  });
  const eli = result.assignments.find((a) => a.participantId === "eli");
  assert.equal(eli.kind, "none");
  assert.equal(eli.dishId, null);
});

test("ties on coverage and likes are broken by fewer rejects", () => {
  const result = computeMatch({
    participants: [person("alice", [1], [6, 7]), person("bob", [4], [2])],
    dishes,
    restaurants,
  });
  // pizza and sushi both have coverage 1 and 1 like; pizza has 1 reject (dish 2), sushi has 0.
  assert.equal(result.winner.restaurantId, "sushi");
});

test("a group where nobody liked anything is flagged as weak instead of crashing", () => {
  const result = computeMatch({ participants: [person("alice", [], [1, 4]), person("bob", [], [6])], dishes, restaurants });
  assert.equal(result.weak, true);
  assert.ok(result.winner.restaurantId);
});

test("median handles odd, even and empty lists", () => {
  assert.equal(median([5, 1, 3]), 3);
  assert.equal(median([1, 2, 3, 10]), 2.5);
  assert.equal(median([]), null);
});

test("formatDuration prints minutes and seconds", () => {
  assert.equal(formatDuration(134000), "2 min 14 s");
  assert.equal(formatDuration(125000), "2 min 05 s");
  assert.equal(formatDuration(45000), "45 s");
});
