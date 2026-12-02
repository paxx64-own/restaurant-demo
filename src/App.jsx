import { useState, useEffect } from "react";
import { dishes, deliveryInfo } from "./data";
import Menu from "./components/Menu";
import Cart from "./components/Cart";
import PaymentModal from "./components/PaymentModal";
import GroupLobby from "./components/group/GroupLobby";
import GroupFlow from "./components/group/GroupFlow";
import GroupStats from "./components/group/GroupStats";
import { addToCart as addItem, cartItemCount, removeFromCart as removeItem } from "./utils/cartQuantity";
import "./App.css";

// No router: ?group=CODE is a group session, ?group alone the "create" screen, ?stats the test dashboard.
function readRoute() {
  const params = new URLSearchParams(window.location.search);
  if (params.has("stats")) return { mode: "stats" };
  if (params.has("group")) {
    const code = (params.get("group") || "").toUpperCase();
    return code ? { mode: "group", code } : { mode: "lobby" };
  }
  return { mode: "menu" };
}

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [cart, setCart] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showPayment, setShowPayment] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (e) => { if (e.key === "Escape") setCartOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cartOpen]);

  useEffect(() => {
    const onPopState = () => setRoute(readRoute());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function navigate(search) {
    window.history.pushState(null, "", `${import.meta.env.BASE_URL}${search}`);
    setRoute(readRoute());
  }

  function addToCart(dish) {
    setCart((current) => addItem(current, dish));
  }

  // "Commander ce panier": the group result fills the existing cart, then the usual checkout takes over.
  function orderGroupBasket(dishesToOrder) {
    setCart((current) => dishesToOrder.reduce((acc, dish) => addItem(acc, dish), current));
    navigate("");
    setCartOpen(true);
  }

  function removeFromCart(id) {
    setCart((current) => removeItem(current, id));
  }

  const cartCount = cartItemCount(cart);

  return (
    <div className="app">
      <header className="app-header">
        <div style={{display:"flex",alignItems:"center",gap:"12px"}}>
          <img src={`${import.meta.env.BASE_URL}dailymeal-logo.svg`} alt="DailyMeal" height="36" />
          <h1>Daily<span style={{color:"#1a271f"}}>Meal</span></h1>
          <span className="delivery-eta">
            <span className="eta-dot" />
            <span className="eta-icon">🛵</span>
            Delivery in {deliveryInfo.etaMin}–{deliveryInfo.etaMax} min
          </span>
        </div>
        <div className="header-actions">
          <button type="button" className="group-cta" onClick={() => navigate("?group")}>
            🎲 On mange quoi ?
          </button>
          <button
            type="button"
            className="cart-badge-wrapper"
            aria-label="Your order"
            aria-expanded={cartOpen}
            aria-controls="cart-panel"
            onClick={() => setCartOpen((open) => !open)}
          >
            <span className="cart-icon">🛒</span>
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </button>
        </div>
      </header>

      <main className="app-main">
        {route.mode === "menu" && (
          <Menu
            dishes={dishes}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onAddToCart={addToCart}
          />
        )}
        {route.mode === "lobby" && (
          <GroupLobby onCreated={(code) => navigate(`?group=${code}`)} onCancel={() => navigate("")} />
        )}
        {route.mode === "group" && (
          <GroupFlow key={route.code} code={route.code} onExit={() => navigate("?group")} onOrder={orderGroupBasket} />
        )}
        {route.mode === "stats" && <GroupStats onExit={() => navigate("")} />}
      </main>
      <div
        className={`cart-backdrop ${cartOpen ? "cart-backdrop--visible" : ""}`}
        aria-hidden="true"
        onClick={() => setCartOpen(false)}
      />
      <Cart
        cart={cart}
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        onRemove={removeFromCart}
        onCheckout={() => { setCartOpen(false); setShowPayment(true); }}
      />
      {showPayment && (
        <PaymentModal
          cart={cart}
          onClose={() => setShowPayment(false)}
          onSuccess={() => { setCart([]); setShowPayment(false); }}
        />
      )}
    </div>
  );
}
