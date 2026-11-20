---
paths:
  - "src/**/*.svelte"
  - "src/**/*.svelte.ts"
  - "src/**/*.svelte.js"
---

# Règles Svelte (fichiers `.svelte`, `.svelte.ts`, `.svelte.js`)

## Avant d'écrire

- Charge les skills `svelte-core-bestpractices` et `svelte-code-writer`, ou délègue au sous-agent
  `svelte-file-editor`.
- Au moindre doute sur une API : MCP `svelte` → `list-sections`, puis `get-documentation` sur les sections
  utiles. Le projet utilise Svelte 5 (runes) et SvelteKit 3 : la doc fait foi, pas la mémoire.

## Après chaque modification

- `svelte-autofixer` sur chaque fichier touché (outil MCP, ou
  `npx @sveltejs/mcp svelte-autofixer src/lib/ui/components/X.svelte --svelte-version <version de svelte>`),
  relancé jusqu'à zéro issue et zéro suggestion.
- Si `svelte.dev` est inaccessible (MCP en échec, mode fichier qui plante) : passer le **contenu**,
  `npx @sveltejs/mcp svelte-autofixer "$(cat src/lib/ui/components/X.svelte)" --svelte-version <version>`,
  lire l'objet `{ issues, suggestions }` affiché et ignorer le code de sortie.
- `npm run check` : 0 erreur, 0 warning.

## Règles du projet

- Runes uniquement : `$state`, `$derived`, `$props`, et `$effect` seulement en dernier recours (jamais pour
  synchroniser deux états). Pas de stores, pas de `export let`, pas de `on:click`, pas de `<slot>`.
- **Aucune règle du jeu dans un composant** : ni légalité, ni coût, ni score, ni texte de règle composé.
  Le composant lit `game.view` / `game.pending` et appelle `game.answer(...)`. S'il manque une information,
  on l'ajoute au moteur (vue, option, `hint`, `blocked`), on ne la recalcule pas dans l'UI.
- Logique d'interface non triviale (sélection par cibles, tri, regroupements) : fonctions **pures** dans
  `src/lib/game/*.ts`, testées en Node ; le composant ne fait que les appeler.
- État du jeu : `GameStore` (`src/lib/game/game-store.svelte.ts`) ; le moteur est la seule source, relue
  par des `$derived` après chaque méthode du store (motif de `docs/architecture.md` § 10). Fourni par
  `createContext` (pas `setContext`/`getContext` bruts). Gros objets immuables : `$state.raw`.
- `{#each}` toujours **à clé** sur un id stable (jamais l'index).
- Liens internes : `href={resolve('/route')}` avec `import { resolve } from '$app/paths'` (ESLint
  `svelte/no-navigation-without-resolve`).
- Styles : uniquement les tokens de `src/lib/ui/theme/tokens.css` (`var(--…)`), aucune couleur en dur.
  Couleur d'un joueur transmise par la propriété CSS `--player-color` (`style:--player-color={…}`).
- États de surbrillance : classes normalisées `is-selectable`, `is-preview`, `is-selected`, `is-blocked`,
  `is-active` (voir `docs/interface.md`), posées avec la syntaxe tableau/objet de `class`, pas `class:`.
- Accessibilité : tout élément cliquable est un `<button>` (ou a un rôle et la gestion clavier),
  `aria-label` sur les jetons et icônes, focus visible, `prefers-reduced-motion` respecté.
- Un composant par fichier dans `src/lib/ui/components/`, props typées par une `interface Props`.
