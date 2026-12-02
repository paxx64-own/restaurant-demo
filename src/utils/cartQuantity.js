export function addToCart(cart, dish) {
  const existing = cart.find((item) => item.id === dish.id);
  if (!existing) return [...cart, { ...dish, quantity: 1 }];
  return cart.map((item) =>
    item.id === dish.id ? { ...item, quantity: item.quantity + 1 } : item
  );
}

export function removeFromCart(cart, id) {
  return cart.filter((item) => item.id !== id);
}

// Single source of truth for the tax rate shown in the cart and the payment modal.
export const TAX_RATE = 0.2;

export function cartItemCount(cart) {
  return cart.reduce((count, item) => count + item.quantity, 0);
}

export function cartSubtotal(cart) {
  return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
