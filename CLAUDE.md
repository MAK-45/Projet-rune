# RUNE — jeu de plateau numérique (Svelte 5)

Jeu de société tour par tour jouable dans le navigateur. Le **moteur de règles** (TypeScript pur) décide de
tout ; l'**interface** (SvelteKit 3 / Svelte 5) affiche l'état et les **choix légaux**, que le joueur n'a
plus qu'à cliquer. Tout ce qui n'est pas un choix est automatique.

- Joué par de **vrais humains** à tour de rôle sur un même écran ; toute place peut être tenue par une **IA**
  (jouer seul contre la machine).
- La **vérification automatique** (`npm run verify` : des bots jouent des milliers de parties et contrôlent
  chaque décision) prouve que les règles sont respectées ; l'utilisateur ne teste pas à la main.

## État du projet

- Avancement, étape courante, verrous : **`PLAN.md`** (source de vérité du suivi).
- Spécification des règles : `docs/regles/` — **pas encore rédigée** (voir `docs/regles/README.md`).
  N'invente et n'implémente **aucune règle de jeu** qui n'y figure pas.

## Workflow obligatoire : une étape à la fois

1. L'utilisateur lance `/etape` (skill `.claude/skills/etape/`). Ne démarre jamais une étape de toi-même.
2. Une étape ne commence que si **toutes les précédentes sont ✅** dans `PLAN.md`. Une étape 🔵
   « À valider » bloque tout : présente son bilan et attends.
3. Seul l'utilisateur valide (`/etape valider`, ou « je valide l'étape N »). Ne passe jamais une étape en ✅
   de ta propre initiative.
4. Reste dans le périmètre de l'étape. Ce qui dépasse va dans « Questions ouvertes » de `PLAN.md`, pas dans
   le code.
5. Fin d'étape : DoD cochée avec preuves (commande → résultat), statut 🔵, commit `etape-N: …`, puis STOP.
6. Entre deux étapes, recommande `/clear` : tout l'état utile est dans `PLAN.md`, ce fichier et `git log`.

## Commandes (disponibles après l'étape 0)

| Commande                                          | Usage                                                         |
| ------------------------------------------------- | ------------------------------------------------------------- |
| `npm run dev`                                     | serveur de dev — http://localhost:5173                        |
| `npm run test`                                    | tous les tests Vitest, une passe, en Node (pas de navigateur) |
| `npx vitest run src/lib/engine/core/flow.spec.ts` | un seul fichier de test                                       |
| `npx vitest run -t "T-CORE-04"`                   | un seul cas de test, par son ID                               |
| `npm run check`                                   | svelte-check + TypeScript                                     |
| `npm run lint`                                    | Prettier (vérification) + ESLint                              |
| `npm run format`                                  | Prettier (écriture)                                           |
| `npm run build`                                   | build statique (SPA) dans `build/`                            |
| `npm run verify`                                  | vérification automatique longue (à partir de l'étape 2)       |

Avant de déclarer une tâche finie : `npm run format && npm run lint && npm run check && npm run test`
doivent passer, plus `npm run build` si l'UI a changé et `npm run verify` si le moteur a changé. Une
violation trouvée par `verify` devient d'abord un test de régression, puis on corrige.

## Architecture (résumé — détail dans `docs/architecture.md`)

- `src/lib/engine/` : moteur **pur**. Aucun import Svelte/DOM, aucun `Math.random`, `Date`, `localStorage`
  (vérifié par un bloc ESLint dédié). Déterministe : configuration + graine + liste des réponses ⇒
  exactement la même partie.
- À tout instant, le moteur expose **une** décision en attente (`PendingDecision`) : le joueur concerné,
  la question, la **liste exhaustive des options légales** et leurs **cibles** (ce qu'il faut surligner).
- `src/lib/game/` : pont réactif (classe `GameStore` en runes, fournie par `createContext`).
- `src/lib/ui/` : composants Svelte **sans aucune règle du jeu** ; ils lisent la vue et appellent
  `game.answer(...)`. Si l'UI a besoin d'une information, c'est le moteur qui la fournit.

## Conventions

- Langue : docs, commentaires, libellés UI, messages de commit en **français** ; identifiants de code en
  **anglais** (correspondance dans le glossaire de `docs/regles/`).
- TypeScript strict, pas de `any`. Types du jeu dans `src/lib/engine/model/`.
- Imports : relatifs sans extension (`./core/flow`) ou alias `#lib/…` **avec extension**
  (`#lib/engine/index.ts`). Sans extension, Vitest résout l'alias mais `svelte-check` échoue. Pas de `$lib`
  (SvelteKit 3 utilise le champ `imports` de `package.json`).
- Tests : `*.spec.ts` à côté du code. Un cas de test de la spec `T-XXX-nn` = un `it('T-XXX-nn: …')`.
  Détail : `docs/tests.md`.
- Toute règle implémentée cite son ID (`// R-XXX-nn`) et a au moins un test.
- Jamais de test désactivé, supprimé ou affaibli pour obtenir du vert : corrige le code ou demande.

## Svelte : obligatoire pour chaque fichier `.svelte`, `.svelte.ts`, `.svelte.js`

- Charge les skills **`svelte-core-bestpractices`** et **`svelte-code-writer`** avant d'écrire, ou délègue au
  sous-agent **`svelte-file-editor`**.
- Valide avec `svelte-autofixer` (outil du MCP `svelte`, ou
  `npx @sveltejs/mcp svelte-autofixer <fichier> --svelte-version <version de package.json>`) jusqu'à zéro
  problème.
- Doc à jour via le MCP `svelte` (`list-sections` puis `get-documentation`) : ne te fie pas à ta mémoire
  pour Svelte 5 / SvelteKit 3.
- Règles détaillées : `.claude/rules/svelte.md` (chargées automatiquement sur les fichiers Svelte).

## Skills réservés à l'utilisateur

- `/grill-me` (et sa dépendance `grilling`) : **uniquement** quand l'utilisateur le demande explicitement.
  Ne propose ni ne lance jamais une séance de questions de ta propre initiative.
- `/etape` : lancé par l'utilisateur.

## Pièges connus

- Les commandes `sv` (`sv create`, `sv add`) écrasent `README.md` et lancent Prettier : génère dans un dossier
  temporaire puis copie (procédure de l'étape 0), et vérifie `git diff` ensuite.
- `.claude/` est exclu de Prettier : ne reformate jamais les skills et agents vendorisés.
- Après un `npm install <paquet>`, lance `npx svelte-kit sync` : sinon ESLint échoue sur « File
  '$app/tsconfig' not found ». Ajoute les dépendances avec `--save-exact` quand une version doit être figée.
- Liens internes : `href={resolve('/route')}` (`import { resolve } from '$app/paths'`), exigé par ESLint
  (`svelte/no-navigation-without-resolve`).
- Session cloud : utiliser l'environnement « Projet-rune » (il autorise `svelte.dev`). Sans accès à
  `svelte.dev`, le serveur MCP `svelte` 0.1.30 plante au démarrage et `list-sections` / `get-documentation` échouent. L'autofixer marche quand même en CLI **en
  passant le contenu** (`npx @sveltejs/mcp svelte-autofixer "$(cat <fichier>)" --svelte-version <v>`) : lire
  le résultat affiché et ignorer le code de sortie. Le mode « chemin de fichier » plante. En session cloud,
  préfixer les commandes réseau Node par `NODE_USE_ENV_PROXY=1`. Détails : `docs/outillage-claude.md`.

## Documentation

- `docs/README.md` — index et ordre de lecture
- `docs/architecture.md` — moteur à décisions, flux en générateurs, état, RNG, vues, liaison Svelte
- `docs/interface.md` — principes UI/UX, surbrillance, sélection par cibles, informations visibles
- `docs/tests.md` — stratégie de tests, format des cas de test, invariants, simulations
- `docs/outillage-claude.md` — skills, agent et MCP installés, versions, mise à jour
- `docs/regles/` — spécification des règles (gabarit dans `docs/regles/README.md`)
