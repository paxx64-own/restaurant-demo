// Fictional catalogue for the DailyMeal group-match POC.
// Dishes follow the same shape as ./data.js (id, name, description, price, category, emoji)
// plus restaurantId / photo / tags. Ids start at 101 so they never collide with the menu in data.js.
// Photo credits: public/photos/CREDITS.md

export const restaurants = [
  { id: "sakura", name: "Sakura Express", cuisine: "japonais", cuisineLabel: "Japonais", emoji: "🍣", tagline: "Sushis & ramen" },
  { id: "napoli", name: "Napoli Fuoco", cuisine: "italien", cuisineLabel: "Italien", emoji: "🍕", tagline: "Pizzas au feu de bois" },
  { id: "bigsmoke", name: "Big Smoke Burgers", cuisine: "burger", cuisineLabel: "Burger", emoji: "🍔", tagline: "Burgers maison" },
  { id: "maharaja", name: "Maharaja Palace", cuisine: "indien", cuisineLabel: "Indien", emoji: "🍛", tagline: "Currys & tandoori" },
  { id: "beyrouth", name: "Beyrouth Mezze", cuisine: "libanais", cuisineLabel: "Libanais", emoji: "🥙", tagline: "Mezzés & wraps" },
  { id: "bangkok", name: "Bangkok Wok", cuisine: "thai", cuisineLabel: "Thaï", emoji: "🍜", tagline: "Wok & soupes thaï" },
  { id: "elfuego", name: "El Fuego Taqueria", cuisine: "mexicain", cuisineLabel: "Mexicain", emoji: "🌮", tagline: "Tacos & burritos" },
  { id: "greenbowl", name: "Green Bowl", cuisine: "healthy", cuisineLabel: "Healthy", emoji: "🥗", tagline: "Bowls & salades" },
];

export const groupDishes = [
  // Sakura Express
  { id: 101, restaurantId: "sakura", name: "Nigiri saumon (6 pièces)", description: "Riz vinaigré et saumon frais", price: 12.5, category: "Mains", emoji: "🍣", photo: "photos/sushi-saumon.jpg", tags: [] },
  { id: 102, restaurantId: "sakura", name: "Maki avocat (8 pièces)", description: "Avocat, concombre et sésame", price: 8.5, category: "Mains", emoji: "🥑", photo: "photos/maki-avocat.jpg", tags: ["veg"] },
  { id: 103, restaurantId: "sakura", name: "Ramen tonkotsu", description: "Bouillon de porc, nouilles, œuf mollet", price: 14.5, category: "Mains", emoji: "🍜", photo: "photos/ramen-porc.jpg", tags: ["pork"] },
  { id: 104, restaurantId: "sakura", name: "Gyoza grillés (6 pièces)", description: "Raviolis grillés au porc et au chou", price: 7.5, category: "Starters", emoji: "🥟", photo: "photos/gyoza.jpg", tags: ["pork"] },

  // Napoli Fuoco
  { id: 105, restaurantId: "napoli", name: "Pizza Margherita", description: "Tomate, mozzarella, basilic", price: 10.5, category: "Mains", emoji: "🍕", photo: "photos/margherita.jpg", tags: ["veg"] },
  { id: 106, restaurantId: "napoli", name: "Pizza Diavola", description: "Salami piquant, mozzarella, piment", price: 13, category: "Mains", emoji: "🌶️", photo: "photos/diavola.jpg", tags: ["pork", "spicy"] },
  { id: 107, restaurantId: "napoli", name: "Pizza 4 fromages", description: "Mozzarella, gorgonzola, parmesan, chèvre", price: 12.5, category: "Mains", emoji: "🧀", photo: "photos/quatre-fromages.jpg", tags: ["veg"] },
  { id: 108, restaurantId: "napoli", name: "Tiramisu", description: "Mascarpone, café et cacao", price: 6.5, category: "Desserts", emoji: "☕", photo: "photos/tiramisu.jpg", tags: ["veg"] },

  // Big Smoke Burgers
  { id: 109, restaurantId: "bigsmoke", name: "Cheeseburger", description: "Bœuf, cheddar, salade, tomate, oignon", price: 12.5, category: "Mains", emoji: "🍔", photo: "photos/cheeseburger.jpg", tags: [] },
  { id: 110, restaurantId: "bigsmoke", name: "Bacon Burger", description: "Bœuf, bacon croustillant, cheddar, sauce BBQ", price: 14, category: "Mains", emoji: "🥓", photo: "photos/bacon-burger.jpg", tags: ["pork"] },
  { id: 111, restaurantId: "bigsmoke", name: "Veggie Burger", description: "Galette de légumes, avocat, sauce yaourt", price: 12, category: "Mains", emoji: "🌱", photo: "photos/veggie-burger.jpg", tags: ["veg"] },
  { id: 112, restaurantId: "bigsmoke", name: "Frites cheddar", description: "Frites maison et cheddar fondu", price: 6.5, category: "Starters", emoji: "🍟", photo: "photos/frites-cheddar.jpg", tags: ["veg"] },

  // Maharaja Palace
  { id: 113, restaurantId: "maharaja", name: "Poulet tikka masala", description: "Poulet mariné, sauce tomate-crème, riz basmati", price: 14.5, category: "Mains", emoji: "🍛", photo: "photos/tikka-masala.jpg", tags: [] },
  { id: 114, restaurantId: "maharaja", name: "Palak paneer", description: "Fromage frais aux épinards, riz basmati", price: 12.5, category: "Mains", emoji: "🥬", photo: "photos/palak-paneer.jpg", tags: ["veg"] },
  { id: 115, restaurantId: "maharaja", name: "Naan au fromage", description: "Pain indien moelleux fourré au fromage", price: 5, category: "Starters", emoji: "🫓", photo: "photos/naan-fromage.jpg", tags: ["veg"] },
  { id: 116, restaurantId: "maharaja", name: "Biryani d'agneau", description: "Riz parfumé aux épices et agneau mijoté", price: 16.5, category: "Mains", emoji: "🍚", photo: "photos/biryani.jpg", tags: ["spicy"] },

  // Beyrouth Mezze
  { id: 117, restaurantId: "beyrouth", name: "Wrap falafel", description: "Falafels, crudités, sauce tahini", price: 9, category: "Mains", emoji: "🌯", photo: "photos/falafel-wrap.jpg", tags: ["veg"] },
  { id: 118, restaurantId: "beyrouth", name: "Chawarma poulet", description: "Poulet grillé à la broche, ail, pickles", price: 11.5, category: "Mains", emoji: "🥙", photo: "photos/chawarma.jpg", tags: [] },
  { id: 119, restaurantId: "beyrouth", name: "Houmous & pita", description: "Purée de pois chiches, huile d'olive, pain pita", price: 7.5, category: "Starters", emoji: "🫘", photo: "photos/houmous.jpg", tags: ["veg"] },
  { id: 120, restaurantId: "beyrouth", name: "Taboulé libanais", description: "Persil, tomate, menthe, boulgour, citron", price: 8, category: "Starters", emoji: "🥗", photo: "photos/taboule.jpg", tags: ["veg"] },

  // Bangkok Wok
  { id: 121, restaurantId: "bangkok", name: "Pad thaï crevettes", description: "Nouilles de riz sautées, crevettes, cacahuètes", price: 13.5, category: "Mains", emoji: "🍤", photo: "photos/pad-thai.jpg", tags: [] },
  { id: 122, restaurantId: "bangkok", name: "Curry vert poulet", description: "Lait de coco, basilic thaï, riz jasmin", price: 14, category: "Mains", emoji: "🍲", photo: "photos/curry-vert.jpg", tags: ["spicy"] },
  { id: 123, restaurantId: "bangkok", name: "Soupe tom yum", description: "Bouillon citronnelle et piment, champignons", price: 9.5, category: "Starters", emoji: "🍲", photo: "photos/tom-yum.jpg", tags: ["spicy"] },
  { id: 124, restaurantId: "bangkok", name: "Rouleaux de printemps", description: "Légumes croquants, menthe, sauce cacahuète", price: 7, category: "Starters", emoji: "🌿", photo: "photos/rouleaux-printemps.jpg", tags: ["veg"] },

  // El Fuego Taqueria
  { id: 125, restaurantId: "elfuego", name: "Tacos al pastor (3)", description: "Porc mariné, ananas, coriandre, oignon", price: 12, category: "Mains", emoji: "🌮", photo: "photos/tacos-pastor.jpg", tags: ["pork", "spicy"] },
  { id: 126, restaurantId: "elfuego", name: "Burrito poulet", description: "Poulet, riz, haricots, fromage, salsa", price: 12.5, category: "Mains", emoji: "🌯", photo: "photos/burrito.jpg", tags: [] },
  { id: 127, restaurantId: "elfuego", name: "Nachos guacamole", description: "Tortillas, guacamole maison, pico de gallo", price: 8.5, category: "Starters", emoji: "🥑", photo: "photos/nachos-guacamole.jpg", tags: ["veg"] },
  { id: 128, restaurantId: "elfuego", name: "Quesadilla fromage", description: "Tortilla grillée, fromage fondu, crème", price: 9.5, category: "Mains", emoji: "🧀", photo: "photos/quesadilla.jpg", tags: ["veg"] },

  // Green Bowl
  { id: 129, restaurantId: "greenbowl", name: "Poké saumon", description: "Riz, saumon, avocat, edamame, sésame", price: 15.5, category: "Mains", emoji: "🐟", photo: "photos/poke-saumon.jpg", tags: [] },
  { id: 130, restaurantId: "greenbowl", name: "Buddha bowl", description: "Falafels, crudités, quinoa et sauce tahini", price: 13, category: "Mains", emoji: "🥗", photo: "photos/buddha-bowl.jpg", tags: ["veg"] },
  { id: 131, restaurantId: "greenbowl", name: "Salade poulet grillé", description: "Poulet grillé, crudités, vinaigrette citron", price: 12.5, category: "Mains", emoji: "🥗", photo: "photos/salade-poulet.jpg", tags: [] },
  { id: 132, restaurantId: "greenbowl", name: "Açaï bowl", description: "Açaï, banane, granola, fruits rouges", price: 9.5, category: "Desserts", emoji: "🫐", photo: "photos/acai-bowl.jpg", tags: ["veg"] },
];

export const diets = [
  { id: "none", label: "Je mange de tout" },
  { id: "veg", label: "🌱 Végétarien" },
  { id: "nopork", label: "🐷 Sans porc" },
];

export const budgets = [10, 15, 20, 25];

// "Sans DailyMeal, combien de temps auriez-vous mis ?" - minutes = midpoint used for the median in /stats.
export const surveyBuckets = [
  { id: "lt5", label: "Moins de 5 min", minutes: 3 },
  { id: "5-10", label: "5 à 10 min", minutes: 7.5 },
  { id: "10-20", label: "10 à 20 min", minutes: 15 },
  { id: "gt20", label: "Plus de 20 min", minutes: 25 },
];
