import { test } from "node:test";
import assert from "node:assert/strict";
import { addToCart, cartItemCount, cartSubtotal, removeFromCart } from "./cartQuantity.js";

const burger = { id: 5, name: "Classic Burger", price: 14 };
const tiramisu = { id: 12, name: "Tiramisu", price: 7 };

test("adding a new dish creates one line with quantity 1", () => {
  assert.deepEqual(addToCart([], burger), [{ ...burger, quantity: 1 }]);
});

test("adding the same dish twice gives one line with quantity 2", () => {
  const cart = addToCart(addToCart([], burger), burger);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].quantity, 2);
});

test("badge counts units, not lines", () => {
  const cart = addToCart(addToCart(addToCart([], burger), burger), tiramisu);
  assert.equal(cartItemCount(cart), 3);
});

test("subtotal multiplies price by quantity", () => {
  const cart = addToCart(addToCart(addToCart([], burger), burger), tiramisu);
  assert.equal(cartSubtotal(cart), 35);
});

test("removing a dish removes its whole line and keeps the others", () => {
  const cart = addToCart(addToCart(addToCart([], burger), burger), tiramisu);
  assert.deepEqual(removeFromCart(cart, burger.id), [{ ...tiramisu, quantity: 1 }]);
});

test("removing a dish that is not in the cart changes nothing", () => {
  const cart = addToCart([], burger);
  assert.deepEqual(removeFromCart(cart, 999), cart);
});
