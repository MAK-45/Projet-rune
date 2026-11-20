# PLAN.md — Plan d'implémentation de RUNE

> **Règle d'or : une seule étape à la fois.** Une étape ne démarre que lorsque **toutes** les précédentes
> sont ✅ validées par l'utilisateur. Claude ne valide jamais une étape lui-même.

## Objectif produit

- **De vrais joueurs humains** jouent ensemble, à tour de rôle sur un même écran.
- **Des IA** peuvent occuper n'importe quelle place : on peut jouer seul contre la machine (niveaux
  Facile, Normal, Difficile).
- L'interface **automatise tout ce qui n'est pas un choix** : le joueur choisit parmi les actions proposées,
  mises en surbrillance, et voit tout ce que possèdent les autres.
- La **vérification automatique des règles** (des bots jouent des milliers de parties et contrôlent chaque
  décision) remplace le test manuel : chaque étape de règles doit la passer (`docs/tests.md` § 2).

## Mode d'emploi

| Commande                       | Effet                                                                     |
| ------------------------------ | ------------------------------------------------------------------------- |
| `/etape`                       | démarre ou reprend l'étape courante ; Claude s'arrête en fin d'étape (🔵) |
| `/etape statut`                | affiche l'avancement sans rien modifier                                   |
| `/etape valider`               | vous validez l'étape 🔵 : elle passe ✅ (la suivante n'est pas lancée)    |
| « corrige … » sur une étape 🔵 | l'étape repasse 🟡, Claude corrige puis la remet 🔵                       |

Conseil : `/clear` entre deux étapes. Tout ce qu'il faut pour reprendre est dans ce fichier, `CLAUDE.md` et
`git log`.

**Statuts** : ⬜ À faire · 🟡 En cours · 🔵 À valider · ✅ Validée · ⛔ Bloquée (prérequis manquant)

## Tableau de suivi

| #   | Étape                                                                  | Statut | Validée le | Commit |
| --- | ---------------------------------------------------------------------- | ------ | ---------- | ------ |
| 0   | Socle technique (SvelteKit, tests, lint, build)                        | ⬜     |            |        |
| 1   | Style graphique : interface et plateau simplifiés (maquette statique)  | ⬜     |            |        |
| 2   | Noyau du moteur + vérification automatique (`npm run verify`)          | ⬜     |            |        |
| 3   | Pont moteur ↔ interface, places humain / IA, sur un mini-jeu jetable   | ⬜     |            |        |
| 4   | Spécification des règles du jeu (version originale)                    | ⛔     |            |        |
| 5   | Découpage détaillé des étapes de règles                                | ⛔     |            |        |
| 6…N | Implémentation des règles, bloc par bloc (lignes créées par l'étape 5) | ⛔     |            |        |
| N+1 | IA adversaires : Facile, Normal, Difficile (jouer seul)                | ⛔     |            |        |
| N+2 | Simulation et équilibrage : « est-ce que ça se joue bien ? »           | ⛔     |            |        |
| N+3 | Partie complète : accueil, sauvegarde, visionneuse, fin de partie      | ⛔     |            |        |

⛔ L'étape 4 attend les règles d'une **version originale** du jeu (voir `docs/regles/README.md`). Les étapes
0 à 3 n'en dépendent pas et peuvent être faites dès maintenant.

## Questions ouvertes

| #   | Question                                                                                                                                                   | Étape | Statut  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------- |
| Q1  | Plusieurs humains sur un écran : leurs mains « tout visible » par défaut, ou écran de passage qui les masque ? (les mains des IA restent toujours cachées) | 1, 3  | ouverte |
| Q2  | Un seul écran partagé suffit-il pour les humains, ou faut-il du jeu en ligne à terme (chacun chez soi : serveur, comptes) ?                                | 2     | ouverte |
| Q3  | Écrans visés : ordinateur et tablette en paysage (≥ 1024 px) seulement, ou aussi mobile ?                                                                  | 1     | ouverte |

## Décisions prises

| #    | Décision                                                                                                                                                                | Source      |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| D-01 | Le jeu est fait pour de vrais joueurs humains, à tour de rôle sur un même écran.                                                                                        | utilisateur |
| D-02 | IA adversaires jouables (jouer seul contre la machine), plusieurs niveaux ; toute place peut être humaine ou IA.                                                        | utilisateur |
| D-03 | La vérification automatique (parties simulées + invariants + oracles) est l'outil principal pour prouver que les règles sont respectées ; pas de test manuel exhaustif. | utilisateur |

---

## Étape 0 — Socle technique

**Objectif** : un projet SvelteKit 3 / Svelte 5 en TypeScript strict, avec tests Vitest (Node), lint, check
et build statique qui passent, et l'arborescence cible en place. Aucune fonctionnalité.

**Prérequis** : aucun.

**Livrables**

- Projet SvelteKit (template minimal, TypeScript) à la racine du dépôt, **sans écraser** `CLAUDE.md`,
  `PLAN.md`, `README.md`, `docs/`, `.claude/`, `.mcp.json`.
- Mode SPA (jeu 100 % client, sauvegarde locale) : `adapter-static` avec `fallback: 'index.html'` et
  `ssr = false`.
- `@sveltejs/mcp@0.1.30` en devDependency (version figée de la CLI utilisée par les skills Svelte).
- Arborescence cible (dossiers avec un `index.ts` vide ou une ligne de README) :
  ```
  src/lib/engine/{core,model,content,rules,view,bots,testing}/
  src/lib/game/
  src/lib/ui/{theme,components,fixtures}/
  src/routes/
  scripts/
  ```
- Un test « smoke » du moteur : `src/lib/engine/core/smoke.spec.ts`.

**Procédure** (répétée de bout en bout le 2026-11-20 avec `sv` 1.7.0, SvelteKit 3.4, Svelte 5.59,
Vitest 5.1 : tout passe)

1. Générer dans un dossier **voisin** — jamais directement dans le dépôt : `sv` écrase `README.md` et
   reformate tout le dossier, `.claude/` compris :
   ```bash
   npx sv@1.7.0 create ../rune-scaffold --template minimal --types ts \
     --add prettier eslint vitest="usages:unit" sveltekit-adapter="adapter:static" --no-install
   ```
   - `vitest="usages:unit"` seulement : l'usage `component` installe des tests **dans un navigateur**
     (exclu par le projet).
   - Pas d'add-on `ai-tools` : skills, agent et MCP sont déjà installés (`docs/outillage-claude.md`).
2. Copier **sans écraser** (commande portable macOS / Linux / Windows), contrôler, puis supprimer le dossier
   temporaire :
   ```bash
   node -e "require('node:fs').cpSync('../rune-scaffold', '.', { recursive: true, force: false })"
   git status   # attendu : uniquement des fichiers nouveaux, aucun fichier existant modifié
   ```
3. Ajouter à `.prettierignore` :
   ```
   # Config Claude Code (skills et agents vendorisés) : ne jamais reformater
   .claude/
   ```
4. Dans `package.json`, `"name": "rune"` (le générateur a mis le nom du dossier temporaire).
5. Installer, puis figer la CLI Svelte **à la version exacte** (sans `--save-exact`, npm écrit `^0.1.30`),
   puis régénérer les types SvelteKit (un `npm install <paquet>` peut supprimer le dossier généré `$app`, et
   ESLint échoue alors sur « File '$app/tsconfig' not found ») :
   ```bash
   npm install
   npm install -D --save-exact @sveltejs/mcp@0.1.30
   npx svelte-kit sync
   ```
6. SPA : dans `vite.config.ts`, `adapter: adapter({ fallback: 'index.html' })` ; créer
   `src/routes/+layout.ts` contenant `export const ssr = false;`.
7. `src/app.html` : `lang="fr"`. Supprimer `src/lib/vitest-examples/`. Page d'accueil réduite à un titre
   « RUNE » et un lien vers `/maquette` ; créer `src/routes/maquette/+page.svelte` (un simple titre pour
   l'instant). Les liens internes passent par `resolve` (règle ESLint
   `svelte/no-navigation-without-resolve`) :
   ```svelte
   <script lang="ts">
   	import { resolve } from '$app/paths';
   </script>

   <h1>RUNE</h1><p><a href={resolve('/maquette')}>Maquette</a></p>
   ```
8. Scripts : garder `"test": "npm run test:unit -- --run"` ; ajouter `"test:watch": "vitest"`.
9. Créer l'arborescence et le test smoke (par exemple `expect(typeof process.versions.node).toBe('string')` :
   il prouve que les tests tournent dans Node).
10. **Garde-fou du moteur** : dans `eslint.config.js`, ajouter ce bloc juste avant le dernier
    (celui qui commence par le commentaire « Override or add rule settings here »). La pureté du moteur
    (`docs/architecture.md`) devient vérifiée par `npm run lint` au lieu d'être une simple consigne :
    ```js
    {
    	// Moteur pur : aucune dépendance à Svelte, au navigateur, au temps ou au hasard natif.
    	files: ['src/lib/engine/**/*.ts'],
    	rules: {
    		'no-restricted-imports': [
    			'error',
    			{
    				patterns: [
    					{
    						group: ['svelte', 'svelte/*', '$app/*', '#lib/ui/*', '#lib/game/*'],
    						message: 'Le moteur est pur : aucun import Svelte ou interface.'
    					}
    				]
    			}
    		],
    		'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'sessionStorage', 'fetch', 'crypto', 'setTimeout', 'setInterval'],
    		'no-restricted-properties': [
    			'error',
    			{ object: 'Math', property: 'random', message: 'Utiliser le RNG de l’état (core/rng.ts).' },
    			{ object: 'Date', property: 'now', message: 'Pas de temps réel dans le moteur.' }
    		],
    		'no-restricted-syntax': [
    			'error',
    			{ selector: "NewExpression[callee.name='Date']", message: 'Pas de temps réel dans le moteur.' }
    		]
    	}
    },
    ```
    Contrôle : un fichier temporaire `src/lib/engine/core/bad.ts` contenant `Math.random()`,
    `new Date()`, `import 'svelte'` et `window` doit produire au moins 4 erreurs à `npx eslint src/lib/engine` ;
    le supprimer ensuite.
11. `npm run format`, puis les vérifications ci-dessous.

**Définition de fini (DoD)**

- [ ] `npm run test` : vert (preuve : nombre de tests)
- [ ] `npm run check` : 0 erreur, 0 warning
- [ ] `npm run lint` : vert
- [ ] `npm run build` : produit `build/index.html`
- [ ] `package.json` : `"name": "rune"` et `"@sveltejs/mcp": "0.1.30"` (sans `^`) ;
      `npx @sveltejs/mcp --version` affiche 0.1.30
- [ ] `git diff` : `.claude/`, `CLAUDE.md`, `PLAN.md`, `README.md`, `docs/`, `.mcp.json` inchangés
- [ ] Arborescence cible présente
- [ ] Garde-fou ESLint du moteur actif (contrôle du point 10 fait, fichier `bad.ts` supprimé)
- [ ] Chaque commande du tableau « Commandes » de `CLAUDE.md` lancée une fois et corrigée si besoin

**Vérification par l'utilisateur** : `npm install && npm run dev`, ouvrir http://localhost:5173 → page
« RUNE ».

**Bilan** : _(rempli par Claude en fin d'étape)_

---

## Étape 1 — Style graphique : interface et plateau simplifiés

**Objectif** : fixer une identité visuelle simple et cohérente, et produire une **maquette statique** de
l'écran de jeu complet avec des données factices. Aucune logique de jeu, aucun import du moteur.

**Prérequis** : étape 0 ✅. Réponses à Q1 et Q3 souhaitées (sinon hypothèses par défaut notées au bilan :
mains visibles, paysage ≥ 1024 px).

**Livrables**

1. `docs/style-graphique.md` — la charte, à faire valider :
   - Direction proposée : **« antique sombre »** — fond nuit bleu-violet, accents or, cartes façon
     parchemin, titres à empattements. Sobre : pas d'illustration, des formes simples.
   - Palette en tokens : fonds (`--bg`, `--surface`, `--surface-2`), texte (`--text`, `--text-muted`),
     accent (`--accent`), états (`--ok`, `--warn`, `--danger`), **5 couleurs de joueur** lisibles sur fond
     sombre, chacune avec une variante claire et une initiale ou un motif (daltonisme). Une couleur sombre
     reçoit un liseré clair.
   - Typographies : titres (proposition : Cinzel, Google Fonts), texte (Inter ou `system-ui`) ; échelle de
     tailles.
   - Espacements, rayons, ombres, durées d'animation (`--dur-fast`, `--dur`), `prefers-reduced-motion`.
   - Iconographie : formes SVG inline (cercle, losange, étoile, flamme…) par type de ressource et de jeton.
   - **États de surbrillance** (définis dans `docs/interface.md`) avec leur rendu exact : contour, halo,
     pulsation, opacité.
   - Contrastes calculés (texte/fond ≥ 4.5:1).
2. `src/lib/ui/theme/tokens.css`, importé une fois dans `src/routes/+layout.svelte` ; thème sombre.
3. Composants de **présentation** (props seulement), dans `src/lib/ui/components/` :

   | Composant         | Rôle                                                                                                                                                                                                                                                             |
   | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `Board`           | grille des zones ; nombre de zones paramétrable ; ordre de résolution visible (numéros)                                                                                                                                                                          |
   | `Zone`            | nom, numéro, conditions d'accès en pictogrammes, emplacements de jetons, états actif / surbrillance                                                                                                                                                              |
   | `Token`           | jeton de valeur 1 à 5 à la couleur du joueur ; variantes « permanent » et « figurine / chef »                                                                                                                                                                    |
   | `ResourceCounter` | icône + nombre (+ maximum éventuel)                                                                                                                                                                                                                              |
   | `PlayerPanel`     | couleur, nom, badge « Humain » ou « IA · niveau », personnage et son état, ressources, jetons disponibles, nombre de cartes en main, cartes publiques, jauges des objectifs de victoire, marqueurs « premier joueur » / « a passé » / « actif » / « réfléchit… » |
   | `Card`            | recto / verso, coût, valeur, marqueur spécial                                                                                                                                                                                                                    |
   | `Hand`            | main du joueur courant                                                                                                                                                                                                                                           |
   | `ActionBar`       | question en cours, options groupées en boutons, « Annuler la sélection », « Valider »                                                                                                                                                                            |
   | `TurnHeader`      | tour, phase, joueur actif, question en cours                                                                                                                                                                                                                     |
   | `GameLog`         | journal chronologique groupé par tour                                                                                                                                                                                                                            |
   | `Tooltip`         | infobulle (raison d'un blocage, texte d'un pouvoir)                                                                                                                                                                                                              |

4. `src/lib/ui/fixtures/maquette.ts` + route `src/routes/maquette/+page.svelte` : écran complet avec
   4 joueurs (2 humains, 2 IA dont une qui « réfléchit »), des jetons sur plusieurs zones, une zone active,
   des cibles dans chacun des états
   `is-selectable` / `is-preview` / `is-selected` / `is-blocked`, une main de 4 cartes, une barre d'actions
   à 3 groupes d'options, 10 lignes de journal.
5. Captures de `/maquette` en 1440×900 et 1024×768 jointes au bilan.

**Disposition de référence** (paysage, ≥ 1024 px)

```
┌──────────────────────────── TurnHeader ────────────────────────────┐
│ Tour 3 · Phase 1 · À Bleu : « Choisissez une zone pour votre jeton »  │
├─────────────────────────────────────────────┬──────────────────────┤
│                                             │ PlayerPanel (actif,  │
│                 Board (zones)               │ déplié en tête)      │
│                                             │ PlayerPanel …        │
├─────────────────────────────────────────────┤ PlayerPanel …        │
│ ActionBar : [groupe A] [groupe B] · Annuler │                      │
├─────────────────────────────────────────────┼──────────────────────┤
│ Hand (main du joueur courant)               │ GameLog              │
└─────────────────────────────────────────────┴──────────────────────┘
```

**DoD**

- [ ] `docs/style-graphique.md` complet (palette, typographies, iconographie, états de surbrillance,
      contrastes)
- [ ] 0 couleur en dur dans les composants (`grep -rnE "#[0-9a-fA-F]{3,8}\b|rgb\(" src/lib/ui/components`
      vide)
- [ ] Les 11 composants existent, props typées, aucun import de `#lib/engine`
- [ ] `/maquette` montre tous les états de surbrillance et 4 panneaux joueurs
- [ ] `svelte-autofixer` : 0 problème sur chaque composant
- [ ] `npm run check`, `npm run lint`, `npm run build`, `npm run test` verts
- [ ] Captures jointes au bilan

**Vérification par l'utilisateur** : `npm run dev` → http://localhost:5173/maquette. Valider la direction
visuelle ou demander des ajustements (couleurs, densité, disposition).

**Bilan** : _(rempli par Claude en fin d'étape)_

---

## Étape 2 — Noyau du moteur + vérification automatique

**Objectif** : la mécanique générique du moteur, **sans aucune règle du jeu**, prouvée par des tests sur un
mini-flux factice. C'est elle qui rend l'interface « automatique » : le moteur avance seul jusqu'à la
prochaine décision et fournit la liste exacte des choix légaux. On y construit aussi la **vérification
automatique** (`npm run verify`) qui, à chaque étape suivante, fera jouer des milliers de parties pour
prouver que les règles sont respectées sans test manuel.

**Prérequis** : étape 1 ✅. Lire `docs/architecture.md` (§ 3 à § 9) et `docs/tests.md` (§ 2, § 5 à § 8).

**Livrables**

```
src/lib/engine/core/
  rng.ts        PRNG à graine (sfc32 ou mulberry32), état stocké dans GameState.rng ; int(), shuffle(), pick()
  decision.ts   PendingDecision, Option, TargetRef, BlockedOption, Answer
  flow.ts       Flow<T>, ask(), choose(), chooseMany(), runFlow()
  events.ts     GameEvent, emit()
  errors.ts     IllegalAnswerError, RuleInvariantError
  engine.ts     createEngine(), answer(), undo(), save(), restore(), snapshot(), stateHash()
  index.ts      API publique du noyau
  __fixtures__/toy-game.ts   mini-flux factice, importé uniquement par les tests
src/lib/engine/testing/
  index.ts      scenario(), play(), optionIds(), expectOptions(), randomBot(), randomPlayout(), checkInvariants()
  verify.ts     vérification automatique générique : N parties, bots, invariants, oracles, couverture des règles,
                écriture des échecs rejouables (docs/tests.md § 2)
src/lib/engine/core/__fixtures__/toy-game.verify.ts   vérification longue du mini-flux (projet Vitest « verify »)
```

- `ctx.trace(ruleId)` dans le contexte des flux (compteur de couverture, hors état).
- `vite.config.ts` : second projet Vitest `verify` (fichiers `src/**/*.verify.ts`, environnement `node`),
  exclu du projet `server` ; script `"verify"` dans `package.json` (lit `VERIFY_GAMES`, `VERIFY_SEED`, par
  défaut 1 000 et 1).
- `.gitignore` : `verification/` (sauvegardes d'échec, rapports).

Mini-flux factice (`toy-game.ts`) : deux joueurs ; un tirage RNG désigne qui commence (puis barrière
d'annulation) ; chacun à son tour choisit 1, 2 ou 3 ; une décision à option unique marquée `auto` est
intercalée ; le premier à atteindre un total ≥ 10 gagne. Ses « règles » appellent `ctx.trace('R-TOY-…')`.
Il n'existe que pour tester le noyau et le vérificateur.

**Cas de test**

| ID        | Étant donné / Quand / Alors                                                                                                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-CORE-01 | Deux RNG de même graine produisent la même suite de 1 000 tirages ; deux graines différentes produisent des suites différentes.                                                                                           |
| T-CORE-02 | `shuffle` renvoie une permutation (mêmes éléments, même taille) et le même ordre pour la même graine.                                                                                                                     |
| T-CORE-03 | Tant que la partie n'est pas finie, `pending` existe, a des options non vides aux ids uniques ; partie finie ⇒ `pending === null`.                                                                                        |
| T-CORE-04 | Répondre un id absent des options ⇒ `IllegalAnswerError` et `stateHash` inchangé.                                                                                                                                         |
| T-CORE-05 | Répondre avec un `decisionId` périmé ⇒ `IllegalAnswerError`. Choix multiple hors bornes `min`/`max` ⇒ `IllegalAnswerError`.                                                                                               |
| T-CORE-06 | `restore(save())` reconstruit une partie au `stateHash` identique et à la même décision en attente.                                                                                                                       |
| T-CORE-07 | `undo()` ⇒ même `stateHash` que le rejeu des n − 1 premières réponses humaines ; impossible de remonter avant une barrière d'annulation.                                                                                  |
| T-CORE-08 | L'état survit à `JSON.parse(JSON.stringify(state))` sans perte ; un contrôleur récursif ne trouve aucune valeur non JSON.                                                                                                 |
| T-CORE-09 | Une décision `auto` à option unique est répondue sans intervention ; la réponse est enregistrée avec `auto: true` et rejouée telle quelle.                                                                                |
| T-CORE-10 | Modifier l'objet renvoyé par `snapshot()` n'altère pas l'état interne du moteur.                                                                                                                                          |
| T-CORE-11 | 200 parties aléatoires (`randomBot`, graines 1 à 200) se terminent sans exception, en moins de 100 décisions, invariants respectés à chaque pas.                                                                          |
| T-CORE-12 | Les événements émis apparaissent dans le journal dans l'ordre d'émission, numérotés (`seq`) sans trou.                                                                                                                    |
| T-CORE-13 | Une variante volontairement boguée du mini-flux (un invariant cassé au 5ᵉ coup) : le vérificateur signale la violation, écrit la sauvegarde d'échec, et `restore` de cette sauvegarde reproduit la violation au même pas. |
| T-CORE-14 | Couverture : après 200 parties du mini-flux, le rapport compte chaque `R-TOY-…` déclenchée ; une règle tracée mais jamais déclenchée est listée comme « non couverte ».                                                   |

**DoD**

- [ ] T-CORE-01 à T-CORE-14 implémentés et verts
- [ ] `npm run verify` sur le mini-flux : 1 000 parties, 0 violation, rapport de couverture affiché (preuve :
      sortie copiée au bilan)
- [ ] Couverture ≥ 90 % des lignes de `src/lib/engine/core/`
      (`npm install -D @vitest/coverage-v8`, puis `npx vitest run --coverage src/lib/engine/core`)
- [ ] Aucune règle ESLint désactivée dans `src/lib/engine/` (`grep -rn "eslint-disable" src/lib/engine` vide)
- [ ] `npm run check`, `npm run lint` (dont le garde-fou du moteur), `npm run test` verts

**Vérification par l'utilisateur** : `npm run test` → les 14 cas T-CORE passent ; `npm run verify` →
0 violation ; lecture rapide de `src/lib/engine/core/index.ts` (l'API doit correspondre à
`docs/architecture.md`).

**Bilan** : _(rempli par Claude en fin d'étape)_

---

## Étape 3 — Pont moteur ↔ interface, places humain / IA, sur un mini-jeu jetable

**Objectif** : prouver de bout en bout la chaîne « moteur → options → surbrillance → clic → le moteur
avance seul → nouvelle décision », avec annulation et reprise après rechargement, sur un mini-jeu
générique minuscule. Chaque place est **humaine ou IA** : des humains jouent à tour de rôle sur l'écran, et
les places IA (IA aléatoire à ce stade) jouent seules. On sécurise l'architecture avant les vraies règles.

**Prérequis** : étape 2 ✅. Lire `docs/interface.md` (§ 3 à § 6, § 14) et `docs/architecture.md` (§ 7,
§ 10, § 13).

**Mini-jeu « Majorités »** (jetable, dans `src/lib/engine/demo/`) : 2 à 4 joueurs ; chacun possède 3 jetons
de valeurs 1, 2 et 3 ; 3 zones A, B, C. À tour de rôle (ordre de table, le joueur 1 commence), chaque
joueur pose **un** de ses jetons sur une zone, jusqu'à ce que tous les jetons soient posés. Puis la
résolution est automatique, zone A, puis B, puis C : la plus forte somme marque 1 point, égalité ⇒
personne. Le plus de points gagne (égalité ⇒ pas de vainqueur).

**Livrables**

- `src/lib/engine/demo/` : modèle, flux, `viewFor`, tests T-DEMO.
- `src/lib/game/selection.ts` : fonctions pures `selectableTargets()`, `narrow()`, `resolveSelection()`
  (sélection par cibles, `docs/interface.md` § 5), tests T-UI-01 à T-UI-04.
- `src/lib/game/storage.ts` : interface `SaveStorage` + implémentation `localStorage` (protégée par
  try/catch) + implémentation mémoire pour les tests.
- `src/lib/game/game-store.svelte.ts` : classe `GameStore` (`docs/architecture.md` § 10), avec les tours
  d'IA (`isAiTurn`, `aiThinking`, enchaînement automatique) ; `src/lib/game/context.ts` :
  `createContext<GameStore>()`.
- `GameConfig.seats` (`docs/architecture.md` § 7) et interface `AiPlayer` (§ 13) avec l'IA `random` ;
  `src/lib/game/ai-worker.ts` : exécution des IA dans un Web Worker (appel direct dans les tests Node).
- Formulaire « Nouvelle partie » de la démo : nombre de joueurs, et pour chaque place « Humain » ou « IA ».
- Composants de l'étape 1 branchés sur le store : surbrillance des cibles, survol d'une option ⇒
  `is-preview`, clic sur une cible ⇒ réduction des options, raccourcis clavier (1–9, Entrée, Échap,
  Ctrl+Z).
- Route `src/routes/demo/+page.svelte` : partie jouable à 2–4 sur un écran, humains et/ou IA, journal,
  « Annuler », « Nouvelle partie », reprise automatique après rechargement, badge « IA » et indicateur
  « réfléchit… » (`docs/interface.md` § 14).

**Cas de test**

| ID        | Étant donné / Quand / Alors                                                                                                                                                                  |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-DEMO-01 | Mise en place : chaque joueur a 3 jetons (1, 2, 3), zones vides, le joueur 1 doit décider.                                                                                                   |
| T-DEMO-02 | Options = jetons non posés du joueur actif × 3 zones, ids `place:<jeton>:<zone>`, cibles `[jeton, zone]` ; aucun jeton d'un autre joueur ni déjà posé.                                       |
| T-DEMO-03 | Après une pose : le jeton est sur la zone, la décision passe au joueur suivant (bouclage en fin de table).                                                                                   |
| T-DEMO-04 | Quand tous les jetons sont posés, aucune décision n'est demandée ; les zones sont résolues A, B, C (événements dans cet ordre) ; égalité ⇒ aucun point.                                      |
| T-DEMO-05 | Fin : `pending === null`, vainqueur correct (ou `null` si égalité) ; 200 parties aléatoires durent exactement 3 × nombre de joueurs décisions.                                               |
| T-UI-01   | Sans sélection, `narrow` renvoie toutes les options et `selectableTargets` l'union de leurs cibles.                                                                                          |
| T-UI-02   | Après sélection d'un jeton, seules les options qui le contiennent restent ; les cibles sélectionnables deviennent les zones compatibles.                                                     |
| T-UI-03   | Une seule option restante et `confirm` faux ⇒ `resolveSelection` la renvoie ; `confirm` vrai ⇒ attend « Valider ».                                                                           |
| T-UI-04   | Cliquer une cible non sélectionnable ne change rien ; la remise à zéro (Échap) rend toutes les options.                                                                                      |
| T-UI-05   | `GameStore` (Node, stockage mémoire) : `answer()` met à jour `snapshot` et `pending` ; `undo()` revient en arrière ; une nouvelle instance créée depuis la sauvegarde a le même `stateHash`. |
| T-UI-06   | 1 humain + 2 IA : après le coup de l'humain, le store fait jouer les 2 IA puis rend la main à l'humain (exactement 2 décisions d'IA, `aiThinking` faux à la fin).                            |
| T-UI-07   | Pendant un tour d'IA, `answer()` d'un humain est ignoré ; `undo()` revient à la dernière décision humaine et annule les coups d'IA qui la suivaient.                                         |

**DoD**

- [ ] T-DEMO-01 à 05 et T-UI-01 à 07 implémentés et verts
- [ ] `npm run verify` sur la démo « Majorités » : 1 000 parties, 0 violation
- [ ] Les composants n'importent que la vue et le store (aucune règle de « Majorités » dans `src/lib/ui/`)
- [ ] `svelte-autofixer` : 0 problème ; `npm run check`, `npm run lint`, `npm run build`, `npm run test`
      verts
- [ ] Partie de démo jouée de bout en bout à la souris **et** au clavier (noté au bilan)

**Vérification par l'utilisateur** : http://localhost:5173/demo — jouer une partie à 3 humains, puis une
partie seul contre 2 IA ; survoler les options, annuler un coup, recharger la page en cours de partie (elle
reprend).

**Bilan** : _(rempli par Claude en fin d'étape)_

---

## Étape 4 — Spécification des règles du jeu (version originale)

**Objectif** : une spécification **implémentable sans deviner** dans `docs/regles/`, au format de
`docs/regles/README.md`.

**Prérequis** : étape 3 ✅ ; les règles d'une version originale du jeu fournies par l'utilisateur.

**Méthode** : Claude rédige la spec à partir des règles fournies ; chaque ambiguïté devient une question
posée à l'utilisateur, puis une `[DÉCISION]` écrite. (Si l'utilisateur le demande, `/grill-me` peut servir
à faire le tour des points flous.)

**DoD**

- [ ] Toutes les règles ont un ID `R-<DOMAINE>-nn`, le glossaire FR → code est complet
- [ ] Tables de contenu complètes : chaque carte, personnage, zone, coût et seuil a une valeur exacte
      (aucune fourchette, aucune valeur « à définir »)
- [ ] 0 balise `[OUVERT]` ; chaque `[DÉCISION]` validée par l'utilisateur
- [ ] Chaque règle a au moins un cas de test `T-…` (Étant donné / Quand / Alors)
- [ ] Ordre de priorité des effets et cas limites écrits (égalités, réserves épuisées, plafonds)

**Bilan** : _(rempli par Claude en fin d'étape)_

---

## Étape 5 — Découpage détaillé des étapes de règles

**Objectif** : remplacer la ligne « 6…N » du tableau par des étapes concrètes, chacune au format du gabarit
ci-dessous, d'une taille tenant dans une session.

**Prérequis** : étape 4 ✅.

**Ordre conseillé** : modèle de données et mise en place → structure du tour et des phases sans effets →
résolution de base → effets simples → ressources et coûts → cartes (par familles) → personnages et pouvoirs
→ conditions de victoire → priorités et cas limites → branchement UI de chaque nouvelle décision au fil de
l'eau.

**DoD**

- [ ] Chaque `T-…` de la spec est affecté à exactement une étape
- [ ] L'ordre respecte les dépendances (aucune étape n'utilise une règle d'une étape suivante)
- [ ] Le tableau de suivi est à jour (étapes 6…N numérotées, puis IA, simulation et partie complète)

---

## Étape N+1 — IA adversaires : jouer seul contre la machine

**Objectif** : des IA crédibles à trois niveaux, qui ne trichent pas et ne gèlent jamais l'interface, pour
jouer seul ou compléter une table de joueurs humains.

**Prérequis** : toutes les étapes de règles ✅ (le jeu complet tourne et passe la vérification
automatique). Lire `docs/architecture.md` § 13 et `docs/interface.md` § 14.

**Livrables**

```
src/lib/engine/bots/
  evaluate.ts   évaluation d'une position pour un joueur (progression vers chaque victoire, ressources, menaces)
  greedy.ts     niveaux « facile » (meilleurs coups + part d'aléa) et « normal » (meilleur coup à 1 pas)
  ismcts.ts     niveau « difficile » : déterminisation de l'information cachée + recherche Monte-Carlo
  index.ts      createAi(level) → AiPlayer
src/lib/engine/content/ai-weights.ts   poids de l'évaluation (données, ajustables sans toucher au code)
```

- `src/lib/game/ai-worker.ts` branché sur ces IA ; budget de réflexion par niveau ; délai d'affichage entre
  deux coups d'IA réglable.
- Le vérificateur (`npm run verify`) peut faire jouer les IA `normal` en plus de `random`.

**Cas de test**

| ID      | Étant donné / Quand / Alors                                                                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-IA-01 | Pour chaque niveau, 500 parties IA contre IA : chaque réponse est légale (0 `IllegalAnswerError`), aucune exception.                                                    |
| T-IA-02 | Même vue, même décision, même graine, même budget ⇒ même coup.                                                                                                          |
| T-IA-03 | Pas de triche : modifier la main d'un adversaire dans l'état complet, sans changer la vue de l'IA, ne change pas son coup.                                              |
| T-IA-04 | Budget : avec un budget de N itérations, l'IA « difficile » fait au plus N simulations (le budget en millisecondes ne sert qu'en jeu, jamais dans les tests).           |
| T-IA-05 | Force relative, 200 parties, places tournantes (dans `npm run verify`) : `facile` bat `random` ≥ 80 % ; `normal` bat `facile` ≥ 65 % ; `difficile` bat `normal` ≥ 55 %. |
| T-IA-06 | Coups évidents (scénarios construits) : une victoire immédiate disponible est jouée par `normal` et `difficile`.                                                        |

**DoD**

- [ ] T-IA-01 à T-IA-06 verts (T-IA-05 dans `npm run verify`)
- [ ] `npm run verify` avec des IA `normal` aux places : 0 violation sur 1 000 parties
- [ ] Partie solo contre 2 IA jouée de bout en bout ; l'interface reste fluide pendant que l'IA
      « difficile » réfléchit
- [ ] `svelte-autofixer`, `npm run check`, `npm run lint`, `npm run build`, `npm run test` verts

**Vérification par l'utilisateur** : jouer seul contre deux IA « facile », puis contre deux IA
« difficile ».

**Bilan** : _(rempli par Claude en fin d'étape)_

---

## Étape N+2 — Simulation et équilibrage

**Objectif** : répondre à « est-ce que ça se joue bien ? » avec des chiffres, en complément de vraies
parties entre humains.

**Livrables**

- Parties entre IA `normal` et `difficile` (étape N+1), graines connues.
- `scripts/simulate.ts` et `npm run sim -- --games 2000 --players 3 --ai normal --seed 1`.
- Rapport `docs/rapports/simulation-AAAA-MM-JJ.md` : durée moyenne et dispersion (tours, décisions),
  répartition des conditions de victoire, taux de victoire par place à table (avantage du premier joueur)
  et par personnage, fréquence d'usage de chaque action, carte et pouvoir (ce qui n'est jamais joué est
  suspect), parties bloquées ou anormalement longues, intervalles de confiance à 95 %.

**DoD**

- [ ] Simulation de 2 000 parties sans erreur, invariants vérifiés
- [ ] Rapport produit, avec une liste de déséquilibres probables et de pistes d'ajustement (aucun
      changement de règle sans accord de l'utilisateur)

---

## Étape N+3 — Partie complète

**Objectif** : une vraie partie de bout en bout, confortable à jouer entre humains et/ou contre des IA.

**Livrables**

- Écran d'accueil : nombre de joueurs ; pour chaque place « Humain » (nom) ou « IA » (niveau) ; couleurs,
  personnages ; graine facultative.
- Écran de fin : vainqueur, condition de victoire, récapitulatif, « Rejouer ».
- Sauvegarde et reprise ; réglages : vitesse d'animation, délai des coups d'IA, passage automatique, mains
  visibles ou masquées entre humains (Q1).
- **Visionneuse de partie** `/replay` : charge une sauvegarde (y compris un échec de la vérification
  automatique), avance et recule coup par coup, affiche le journal et l'éventuelle violation.
- Revue d'accessibilité : clavier, contrastes, daltonisme.

---

## Annexe — gabarit d'une étape de règles (utilisé par l'étape 5)

```markdown
## Étape X — <titre>

**Objectif** : <une phrase>
**Prérequis** : étape X−1 ✅
**Règles couvertes** : R-…, R-… (`docs/regles/<fichier>.md`)
**Livrables** : <fichiers créés ou modifiés>
**Cas de test** : T-…, T-… (repris de la spec, Étant donné / Quand / Alors)

**DoD**

- [ ] Tous les T-… listés implémentés et verts (tests écrits avant le code)
- [ ] Options vérifiées en présence ET en absence pour chaque nouvelle décision
- [ ] Invariants et oracles des nouvelles règles ajoutés au vérificateur ; chaque règle appelle
      `ctx.trace('R-…')`
- [ ] `npm run verify` : 0 violation sur ≥ 1 000 parties ; chaque règle de l'étape apparaît dans la
      couverture (sinon scénario ciblé ajouté) — sortie copiée au bilan
- [ ] Nouvelles décisions branchées dans l'UI (cibles, libellés, `blocked`), `svelte-autofixer` à 0
- [ ] `npm run check`, `npm run lint`, `npm run build`, `npm run test` verts

**Vérification par l'utilisateur** : <quoi lancer, quoi regarder>
**Bilan** : _(rempli par Claude)_
```
