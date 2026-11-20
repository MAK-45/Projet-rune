---
paths:
  - "src/lib/engine/**"
---

# Règles du moteur (`src/lib/engine/`)

- TypeScript pur. Interdits dans tout le dossier : imports de `svelte`, `$app`, `#lib/ui`, `#lib/game`,
  DOM, `window`, `document`, `localStorage`, `fetch`, `Math.random`, `Date`, `crypto`, timers. Un bloc ESLint
  dédié (`eslint.config.js`, ajouté à l'étape 0) le vérifie : ne jamais le désactiver (`eslint-disable`).
- Déterminisme : tout aléa passe par le RNG stocké dans l'état (`core/rng.ts`). Même configuration + même
  graine + mêmes réponses ⇒ même état (vérifié par les tests T-CORE).
- `GameState` est JSON-sérialisable : objets simples, tableaux, nombres, chaînes, booléens, `null`.
  Pas de classes, `Map`, `Set`, `undefined`, fonctions, `NaN`/`Infinity`.
- Les règles sont des **flux en générateurs** (`rules/`). Chaque choix d'un joueur passe par
  `yield* ask(...)` / `yield* choose(...)` ; un flux ne lit jamais une préférence d'interface.
- Options **exhaustives et uniquement légales** : proposer une option illégale ou omettre une option légale
  est un bug. Ids d'option stables, uniques et lisibles (`pass`, `place:t12:z4`).
- Une option porte ses `targets` (ce que l'UI surligne). Ce qui est visible mais impossible va dans
  `blocked` avec la raison en français.
- Les nombres du jeu (coûts, seuils, plafonds, quantités) vivent dans `content/` sous forme de tables
  typées ; aucun nombre magique dans les flux.
- Plafonds, réserves épuisées et ressources minimales : appliqués par des helpers uniques de `model/`,
  jamais recodés dans chaque effet.
- Chaque changement d'état significatif émet un événement (`ctx.emit`) avec un texte français : il alimente
  le journal de l'UI et les assertions des tests.
- Toute fonction de règle cite l'ID de sa règle (`// R-XXX-nn`) ; le fichier `*.spec.ts` voisin contient
  les cas `T-…` correspondants.
- Erreurs : `IllegalAnswerError` pour une réponse hors options (état inchangé), `RuleInvariantError` pour
  un invariant cassé (c'est un bug du moteur, jamais une situation de jeu).
