# 🍕 Restaurant Demo

A Deliveroo-style restaurant ordering app built with React + Vite.

## Features

- Browse menu items and add to cart
- Multi-step payment flow
- Deliveroo brand identity

## Getting Started

```bash
npm install
npm run dev
```

## Tech Stack

- React 19
- Vite
- GitHub Actions (Claude PR review)

## 🎲 DailyMeal « On mange quoi ? » (POC)

Choix de repas en groupe par swipe, pour tester **l'efficacité** : un groupe se met-il d'accord plus vite qu'en discutant ?
Les restaurants et les plats sont fictifs ; les photos viennent de Wikimedia Commons (voir `public/photos/CREDITS.md`).

### Lancer un test (même Wi-Fi)

```bash
npm run group
```

Vite affiche une ligne `Network: http://192.168.x.x:5173/restaurant-demo/`. Ouvre cette adresse, clique sur **🎲 On mange quoi ?**, crée une session et **partage le lien** affiché (`…?group=ABCD`) aux autres, qui l'ouvrent sur leur PC.

1. L'hôte crée la session : **le chrono démarre**.
2. Chacun saisit son prénom, ses critères (budget, régime, cuisines à éviter) puis swipe ~16 plats (boutons, glisser ou flèches ← →).
3. Quand tout le monde a voté (ou quand l'hôte clique sur « Terminer sans les retardataires »), le **même résultat** s'affiche partout, avec le temps de décision.
4. Chacun répond au mini-sondage : « sans DailyMeal, combien de temps auriez-vous mis ? ».
5. Les résultats du test sont sur `?stats` (ex. `http://localhost:5173/restaurant-demo/?stats`) et dans `server/sessions.json`.

Si les autres ne peuvent pas ouvrir le lien :
- Windows : autoriser Node.js dans le pare-feu pour les **réseaux privés** (la fenêtre s'affiche au premier lancement).
- Certains Wi-Fi isolent les appareils entre eux : utiliser le partage de connexion d'un téléphone.
- Les sessions sont gardées en mémoire et dans `server/sessions.json` : redémarrer le serveur ne les perd pas, mais ne lance pas deux serveurs en même temps.

### Où est le code

| | |
|---|---|
| `server/groupStore.js`, `server/groupApi.js` | sessions, votes, résultat, stats ; plugin Vite qui sert `/api/group/*` |
| `src/utils/groupMatch.js` | construction du deck et calcul du match (testé dans `groupMatch.test.js`) |
| `src/groupData.js` | restaurants et plats fictifs |
| `src/components/group/` | écrans : lobby, critères, swipe, attente, résultat, stats |

Le résultat se calcule ainsi : le restaurant qui contente le **plus de personnes** gagne (au moins un plat liké dans leur budget), puis le plus de likes, puis le moins de rejets.
