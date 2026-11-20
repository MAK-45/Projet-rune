# Architecture

Ce document décrit **comment** le jeu est construit. Il ne contient aucune règle du jeu : celles-ci vivent
dans `docs/regles/`. Les exemples de code sont des esquisses de conception ; les signatures exactes sont
fixées à l'implémentation (étapes 2 et 3) puis tenues à jour ici.

## 1. Objectifs

| Objectif                      | Conséquence technique                                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Tout est automatique          | Le moteur avance seul jusqu'à la prochaine décision d'un joueur et calcule lui-même les choix légaux.           |
| Le joueur ne fait que choisir | Chaque décision arrive avec la **liste exhaustive** des options légales et leurs cibles à surligner.            |
| Règles testables en code      | Moteur en TypeScript pur, exécuté par Vitest dans Node, sans navigateur.                                        |
| Parties reproductibles        | Déterminisme total : configuration + graine + réponses ⇒ même partie (sauvegarde, annulation, bugs rejouables). |
| Information cachée maîtrisée  | L'interface affiche une **vue** calculée par le moteur pour un spectateur donné.                                |
| Évolutif                      | Le même moteur pourra tourner côté serveur pour un jeu en ligne (question Q2 de `PLAN.md`).                     |

## 2. Vue d'ensemble

```
            ┌──────────────────────── src/lib/ui ────────────────────────┐
            │ Composants Svelte : affichent la vue, surlignent les cibles, │
            │ envoient les ids d'options choisis. Aucune règle.           │
            └───────────────▲───────────────────────────┬─────────────────┘
                 vue, décision en attente,              │ answer(optionIds)
                 cibles sélectionnables                 │
            ┌───────────────┴──────── src/lib/game ─────▼─────────────────┐
            │ GameStore (runes) : snapshot immuable, vue dérivée,          │
            │ sélection en cours, sauvegarde locale                        │
            └───────────────▲───────────────────────────┬─────────────────┘
                 snapshot(), pending                    │ engine.answer(answer)
            ┌───────────────┴─────── src/lib/engine ────▼─────────────────┐
            │ Moteur pur : flux de règles (générateurs), RNG à graine,     │
            │ validation des réponses, journal d'événements, rejouabilité  │
            └──────────────────────────────────────────────────────────────┘
```

Règle de dépendance : `ui` → `game` → `engine`. Jamais l'inverse. `engine` n'importe rien du projet hors de
son dossier.

## 3. Arborescence et responsabilités

```
src/lib/engine/
  core/        Noyau générique, indépendant du jeu : décisions, flux, moteur, RNG, événements, erreurs
  model/       Types du jeu (GameState, PlayerState, zones, jetons, cartes…) + helpers de plafonds/réserves
  content/     Données du jeu : tables typées (zones, cartes, personnages, coûts, seuils)
  rules/       Flux de règles : mise en place, tour, phases, résolution, effets, victoire
  view/        viewFor() : vue d'un spectateur (information cachée masquée) + sélecteurs d'affichage
  bots/        Joueurs automatiques : aléatoire, heuristique
  testing/     Outils de test : scenario(), play(), optionIds(), randomPlayout(), invariants
  demo/        Mini-jeu « Majorités » de l'étape 3 (jetable)
  index.ts     API publique du moteur (seul point d'entrée importé par src/lib/game)
src/lib/game/
  game-store.svelte.ts   GameStore : pont réactif moteur ↔ Svelte
  context.ts             createContext<GameStore>()
  selection.ts           Sélection par cibles (fonctions pures, testées en Node)
  storage.ts             Sauvegarde locale (interface + localStorage + mémoire pour les tests)
src/lib/ui/
  theme/tokens.css       Design tokens (étape 1)
  components/            Composants de présentation
  fixtures/              Données factices de la maquette
src/routes/
  +layout.ts             export const ssr = false (SPA)
  +page.svelte           Accueil
  maquette/              Maquette statique (étape 1)
  demo/                  Mini-jeu (étape 3)
  partie/                La vraie partie (étapes de règles)
scripts/
  simulate.ts            Simulations de parties (étape « Simulation et équilibrage »)
```

## 4. L'état du jeu (`GameState`)

- **Un seul objet** décrit toute la partie à un instant donné. Il est **JSON-sérialisable** : objets simples,
  tableaux, nombres, chaînes, booléens, `null`. Pas de classes, `Map`, `Set`, `undefined`, fonctions.
- Les entités ont des **ids stables et lisibles** (`p1`…`p5` pour les joueurs, `t12` pour un jeton,
  `z4` pour une zone, `c17` pour une carte). Les références se font par id, jamais par objet imbriqué partagé.
- Les tableaux ordonnés ont un sens explicite (ordre de table, ordre de pioche : le premier élément est le
  dessus de la pile).
- Partie générique (le reste est défini par la spec des règles) :

```ts
// model/state.ts (esquisse)
export interface GameState {
	format: 1; // version du format d'état
	config: GameConfig; // joueurs, couleurs, personnages, options de partie
	rng: RngState; // état du générateur pseudo-aléatoire
	round: number;
	phase: string;
	players: PlayerState[]; // dans l'ordre de table
	// … plateau, pioches, marché, réserve : définis par docs/regles/
	log: GameEvent[];
	result: { winners: PlayerId[]; reason: string } | null;
}
```

- **Plafonds et réserves** (maximum d'une ressource, stock épuisé, valeur minimale) : appliqués par des
  helpers uniques de `model/` (`gainResource`, `takeFromSupply`…), jamais recodés dans chaque effet. Un gain
  impossible est tronqué ou refusé selon la règle, et l'événement émis le dit.

## 5. Décisions et options

À tout instant, la partie est soit **terminée**, soit **en attente d'une décision d'un joueur**.

```ts
// core/decision.ts (esquisse)
export type PlayerId = string;

export type TargetKind = 'zone' | 'token' | 'card' | 'player' | 'resource' | 'slot' | 'deck';
export interface TargetRef {
	kind: TargetKind;
	id: string;
}

export interface Option {
	id: string; // stable, unique dans la décision, lisible : 'pass', 'place:t12:z4'
	label: string; // français, court : « Poser le jeton 3 sur la zone 4 »
	group?: string; // regroupement dans la barre d'actions : « Poser », « Cartes », « Pouvoirs »
	targets: TargetRef[]; // éléments à surligner et à cliquer, dans l'ordre de sélection suggéré
	hint?: string; // conséquence affichée au survol : « coûte 1 ressource »
}

export interface BlockedOption {
	label: string;
	targets: TargetRef[];
	reason: string; // « Il faut au moins 3 ressources X »
}

/** Ce qu'un flux demande (l'id est attribué par le moteur). */
export interface Ask {
	player: PlayerId;
	prompt: string; // « Choisissez une zone pour votre jeton »
	options: Option[]; // exhaustif, jamais vide
	select?: { min: number; max: number }; // choix multiple ; absent = exactement 1
	confirm?: boolean; // exiger un clic « Valider » même s'il ne reste qu'une option
	auto?: boolean; // si une seule option : le moteur peut répondre seul
	blocked?: BlockedOption[]; // ce qui est visible mais impossible, et pourquoi
	context?: Record<string, string | number>; // ex. { zone: 'z4', cout: 2 }
}

export interface PendingDecision extends Ask {
	id: string; // 'd1', 'd2'… unique dans la partie
}

export interface Answer {
	decisionId: string;
	optionIds: string[];
}
```

Contrats (testés) :

1. **Exhaustivité et légalité** : `options` contient toutes les actions légales et seulement elles.
   Une option illégale proposée ou une option légale absente est un bug.
2. **Ids stables** : le même choix a le même id d'une partie à l'autre ; les tests s'appuient dessus.
3. **Cibles** : chaque option liste ce qu'elle touche ; l'UI s'en sert pour la surbrillance et la sélection
   par clic (`docs/interface.md` § 5).
4. **Une décision = un joueur.** Les situations « chacun dans l'ordre peut agir » sont une suite de
   décisions individuelles.
5. **Choix combinés** : préférer une seule décision aux options atomiques (`place:<jeton>:<zone>`) plutôt
   que deux questions successives ; l'UI permet de choisir le jeton puis la zone par clics. Si les
   combinaisons explosent (choisir 4 éléments parmi 10), utiliser `select` ou des décisions successives.
6. **Libellés** : tous les textes (`prompt`, `label`, `hint`, `reason`, événements) sont produits par le
   moteur, en français. L'UI ne compose aucune phrase de règle.

## 6. Flux de règles en générateurs

Les règles s'écrivent comme du code séquentiel qui **s'interrompt** à chaque choix d'un joueur. Un flux est
un générateur : il `yield` une demande de décision et reprend avec les ids choisis (déjà validés).

```ts
// core/flow.ts (esquisse)
export type Flow<T = void> = Generator<Ask, T, string[]>;

export function* ask(request: Ask): Flow<string[]> {
	return yield request;
}

export function* choose(request: Ask): Flow<Option> {
	const [id] = yield* ask(request);
	const option = request.options.find((o) => o.id === id);
	if (!option) throw new RuleInvariantError(`option inconnue ${id}`);
	return option;
}
```

Le contexte passé aux flux :

```ts
export interface Ctx {
	state: GameState; // copie de travail du moteur, mutée directement par les flux
	rng: Rng; // seule source d'aléa
	emit(event: Omit<GameEvent, 'seq'>): void;
	revealBarrier(): void; // de l'information cachée vient d'être révélée : pas d'annulation en deçà
}
```

Exemple générique — chacun, dans l'ordre, peut agir ou passer :

```ts
// rules/… (esquisse)
export function* eachPlayerMayAct(ctx: Ctx, order: PlayerId[]): Flow {
	for (const player of order) {
		const actions = legalActions(ctx.state, player); // calcul pur, testé à part
		const choice = yield* choose({
			player,
			prompt: 'Jouez une action ou passez',
			options: [...actions, { id: 'pass', label: 'Passer', targets: [] }],
			auto: actions.length === 0 // seule « Passer » possible ⇒ réponse automatique
		});
		if (choice.id !== 'pass') yield* applyAction(ctx, player, choice);
	}
}
```

Règles d'écriture :

- Les flux se **composent** avec `yield*` (une phase appelle la résolution d'une zone, qui appelle un effet,
  qui peut poser une question). Tout effet capable de poser une question est lui-même un `Flow`.
- La **légalité** est calculée par des fonctions pures séparées (`legalActions`, `canApply`…), testées
  directement ; le flux ne fait que les appeler. Pour un effet, `canApply` et `apply` doivent coïncider
  exactement (un effet déclaré jouable doit pouvoir s'appliquer en entier).
- Chaque changement d'état significatif émet un événement (`ctx.emit`).
- Un flux ne lit jamais l'heure, le hasard natif, une préférence d'interface ou une variable globale.

## 7. Le moteur : exécution, validation, réponses automatiques

```ts
// core/engine.ts (esquisse)
export interface GameDefinition<S extends GameState = GameState, V = unknown> {
	setup(config: GameConfig, rng: Rng): S; // mise en place, déterministe
	main(ctx: Ctx): Flow; // flux principal de la partie
	view(state: S, viewer: Viewer): V; // vue d'un spectateur (§ 11)
}

export interface Engine {
	readonly pending: PendingDecision | null; // null = partie terminée
	snapshot(): GameState; // copie indépendante
	answer(answer: Answer): void; // lève IllegalAnswerError, état inchangé
	canUndo(): boolean;
	undo(): void;
	save(): SaveFile;
}

export function createEngine(game: GameDefinition, config: GameConfig, seed: number): Engine;
export function restore(game: GameDefinition, save: SaveFile): Engine;
export function stateHash(state: GameState): string; // empreinte stable (ex. FNV-1a sur JSON.stringify)
```

Fonctionnement :

1. `createEngine` exécute `setup`, démarre `main` et **avance jusqu'à la première décision**.
2. `answer` vérifie : `decisionId` égal à celui en attente, ids présents dans les options, nombre d'ids dans
   les bornes `select`. Sinon `IllegalAnswerError` et rien ne change.
3. La réponse est enregistrée, le générateur reprend, et le moteur **enchaîne seul** tout ce qui n'est pas un
   choix (résolutions, gains, passages de phase) jusqu'à la décision suivante ou la fin de partie.
4. **Réponses automatiques** : une demande `auto: true` à option unique est répondue par le moteur, sauf si
   la politique d'interface l'interdit pour ce joueur (réglage « toujours me demander », fourni au moteur
   hors de l'état). La réponse est enregistrée avec `auto: true`.
5. `snapshot()` renvoie une copie (`structuredClone`) : rien à l'extérieur ne peut modifier l'état interne.

## 8. Rejouabilité : sauvegarde, annulation, barrières

```ts
export interface SaveFile {
	format: 1;
	config: GameConfig;
	seed: number;
	answers: Array<Answer & { auto?: true }>;
}
```

- **Sauvegarde** = configuration + graine + réponses. C'est petit, lisible, et suffisant : `restore` rejoue
  les réponses dans l'ordre et retombe exactement sur le même état (vérifié par `stateHash`).
- **Annulation** = rejeu sans la dernière réponse humaine (et les réponses automatiques qui la suivent).
  Une partie compte rarement plus de quelques milliers de décisions : le rejeu prend quelques millisecondes.
- **Barrière d'annulation** : quand un flux révèle une information cachée (pioche, carte retournée), il
  appelle `ctx.revealBarrier()`. On ne peut plus annuler en deçà : impossible de voir une carte puis de
  revenir en arrière.
- **Rapports de bug** : un fichier de sauvegarde suffit à reproduire un problème, et devient un test de
  régression (`docs/tests.md` § 4, niveau 4).
- Le champ `format` permet de refuser proprement une sauvegarde d'une version incompatible.

## 9. Aléa (RNG) et événements

- PRNG à graine (sfc32 ou mulberry32), dont l'état (quelques entiers) est stocké dans `GameState.rng`.
  API : `int(n)` (0 ≤ x < n), `shuffle(tableau)`, `pick(tableau)`. Aucune autre source d'aléa n'existe dans
  le moteur.
- La graine est choisie à la création de la partie (par l'UI, ou fixée pour les tests et les simulations).
- Événements :

```ts
export interface GameEvent {
	seq: number; // numéro d'ordre, sans trou
	type: string; // 'tokenPlaced', 'zoneResolved', …
	player?: PlayerId;
	text: string; // « Rouge pose un jeton 3 sur la zone 4 »
	data?: Record<string, string | number | boolean | null>;
}
```

Le journal de l'UI affiche `text` ; les tests et les animations utilisent `type` et `data`.

## 10. Liaison avec Svelte : `GameStore`

Le store est une classe à runes (`.svelte.ts`) — pas de stores Svelte 4, pas d'`$effect` pour synchroniser.

```ts
// src/lib/game/game-store.svelte.ts (esquisse — valider avec les skills Svelte et svelte-autofixer)
export class GameStore {
	#engine: Engine;
	#storage: SaveStorage;
	#version = $state(0); // incrémenté à chaque changement du moteur : seule source de réactivité

	viewer = $state<Viewer>('all');
	selection = $state<TargetRef[]>([]); // cibles déjà cliquées dans la décision en cours

	// Dérivés paresseux : relus seulement après un changement de #version.
	snapshot = $derived.by(() => {
		void this.#version;
		return this.#engine.snapshot();
	});
	pending = $derived.by(() => {
		void this.#version;
		return this.#engine.pending;
	});
	canUndo = $derived.by(() => {
		void this.#version;
		return this.#engine.canUndo();
	});
	view = $derived(viewFor(this.snapshot, this.viewer));
	candidates = $derived(narrow(this.pending?.options ?? [], this.selection));

	constructor(engine: Engine, storage: SaveStorage) {
		this.#engine = engine;
		this.#storage = storage;
	}

	answer(optionIds: string[]) {
		const pending = this.pending;
		if (!pending) return;
		this.#engine.answer({ decisionId: pending.id, optionIds });
		this.#changed();
	}

	undo() {
		this.#engine.undo();
		this.#changed();
	}

	#changed() {
		this.selection = [];
		this.#version += 1;
		this.#storage.write(this.#engine.save()); // dans la méthode, pas dans un $effect
	}
}
```

Pourquoi ce motif : le moteur est un objet externe non réactif ; **tous** ses changements passent par les
méthodes du store, qui incrémentent `#version`. Les dérivés relisent alors le moteur. Pas d'`$effect`, pas de
copie d'état à synchroniser à la main, et le store se teste dans Node (T-UI-05).

```ts
// src/lib/game/context.ts
import { createContext } from 'svelte';
export const [getGame, setGame] = createContext<GameStore>();
```

- La page de partie crée le `GameStore` (nouvelle partie ou reprise depuis le stockage) et l'enregistre
  avec `setGame` ; les composants le lisent avec `getGame()`.
- `selection.ts` contient la logique de sélection par cibles (pure) ; le store ne fait que l'appeler.
- Le stockage est injecté (`SaveStorage`) : `localStorage` dans l'app, mémoire dans les tests Node.

## 11. Information cachée et vues

```ts
export type Viewer = PlayerId | 'all'; // 'all' = mode « tout visible »
```

- `viewFor(state, viewer)` produit ce que ce spectateur a le droit de voir : mains adverses réduites à leur
  **nombre**, ordre des pioches masqué (nombre de cartes seulement), état du RNG retiré.
- L'UI affiche **toujours** une vue, jamais l'état brut. Le mode « tout visible » (Q1 de `PLAN.md`) utilise
  `viewer = 'all'`.
- La vue contient aussi les **résumés d'affichage** pour que l'UI n'ait rien à calculer : progression de
  chaque joueur vers chaque condition de victoire, valeurs calculées (scores, influences…), marqueurs
  (premier joueur, a passé, actif).
- Les options d'une décision ne révèlent rien qui soit caché au joueur qui décide.

## 12. Contenu (données) et effets

- Les éléments du jeu sont des **données** dans `content/` : tables typées avec `as const satisfies`, sans
  aucune logique. Équilibrer le jeu = modifier ces tables, pas le moteur.

```ts
// content/cards.ts (esquisse, contenu fictif)
export const CARDS = [
	{
		id: 'c01',
		name: 'Exemple',
		copies: 2,
		effect: 'gainResource',
		params: { resource: 'gold', amount: 3 }
	}
] as const satisfies readonly CardDef[];
```

- Chaque effet est implémenté **une fois** dans `rules/effects/` et référencé par son id :

```ts
export interface EffectImpl<P> {
	canApply(state: GameState, player: PlayerId, params: P): true | { reason: string };
	apply(ctx: Ctx, player: PlayerId, params: P): Flow;
}
```

- `canApply` alimente à la fois les options (jouable) et `blocked` (visible mais impossible, avec raison).

## 13. Bots

```ts
export type Bot = (view: unknown, decision: PendingDecision, rng: Rng) => string[];
```

- `randomBot` : choisit uniformément parmi les options (et un nombre aléatoire d'éléments dans les bornes
  d'un choix multiple). Sert aux tests d'invariants et de robustesse.
- `heuristicBot` (étape de simulation) : pour chaque option, rejoue la partie sur une copie, évalue l'état
  obtenu (ressources, progression vers la victoire) et prend la meilleure. Il ne lit que sa **vue**.
- Les bots ne reçoivent que des données JSON : ils peuvent tourner dans Node (simulations) ou dans le
  navigateur (jouer contre l'ordinateur, Q4).

## 14. Évolution : jeu en ligne

Non prévu à court terme (Q2). L'architecture le permet sans réécriture : le serveur exécute le même moteur,
les clients envoient des `Answer`, le serveur valide, puis envoie à chacun sa vue (`viewFor`) et la décision
en attente s'il est concerné. Il faudrait alors passer de `adapter-static` à un adaptateur serveur et
choisir un transport (WebSocket).
