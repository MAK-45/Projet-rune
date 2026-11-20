# Stratégie de tests

Les règles se vérifient **en code**, avec Vitest dans Node : pas de navigateur, pas de clics simulés. La
suite complète doit rester rapide (objectif : moins de 30 secondes) pour être lancée à chaque modification.

## 1. Principes

1. **La spec est la source des tests.** Chaque règle `R-…` de `docs/regles/` a des cas de test `T-…`
   rédigés en « Étant donné / Quand / Alors » ; chacun devient exactement un `it('T-…: …')`.
2. **Tests d'abord** pour le moteur : on écrit les cas de l'étape (ils échouent), puis le code.
3. **On teste ce que le joueur verrait** : les options proposées (présence **et** absence), puis l'état et
   les événements produits.
4. **Déterminisme** : graine fixée partout ; un test qui échoue une fois sur dix est un bug à corriger.
5. **Jamais de vert artificiel** : pas de `.skip`, pas d'assertion affaiblie, pas de snapshot régénéré sans
   comprendre la différence.

## 2. Vérification automatique des règles (le « mode auto »)

Le jeu est complexe : impossible de tout tester à la main. La vérification automatique fait jouer des
milliers de parties complètes par des bots et contrôle, **à chaque décision**, que le moteur respecte les
règles. C'est l'outil principal de test ; les cas `T-…` (niveau 2) couvrent en plus les situations précises.
Elle ne remplace pas le jeu : les vraies parties se jouent entre humains, ou contre les IA.

**Ce qu'elle fait** (`src/lib/engine/testing/verify.ts`, lancée par `npm run verify`) :

1. Pour chaque graine de 1 à N : crée une partie (nombre de joueurs et options tirés au sort), fait jouer
   chaque siège par un bot : `random` pour explorer les recoins improbables, puis, dès qu'elles existent,
   les IA `normal` pour des parties réalistes.
2. Après **chaque** réponse, contrôle :
   - les **invariants** (§ 8) : conservation du matériel, bornes, unicité, une seule décision en attente… ;
   - les **oracles** : pour les règles qui calculent (qui remporte une zone, coût d'une action, score), une
     seconde implémentation volontairement naïve, écrite directement depuis la spec
     (`src/lib/engine/testing/oracles/`), doit trouver le même résultat que le moteur ;
   - la **légalité exhaustive** : chaque option proposée, jouée sur une copie, ne provoque aucune erreur ; une
     option annoncée impossible (`blocked`) l'est vraiment ;
   - le **rejeu** : `restore(save())` redonne la même empreinte ;
   - la **terminaison** : la partie finit en moins de `maxDecisions` décisions.
3. À la première violation : arrête cette partie, écrit `verification/echecs/<graine>.json` (sauvegarde
   rejouable jusqu'au pas fautif + message + règle concernée), puis passe à la graine suivante. Le dossier
   `verification/` est ignoré par git.
4. Affiche un rapport : parties jouées, violations par type, durée moyenne, **couverture des règles**.

**Couverture des règles** : chaque règle implémentée appelle `ctx.trace('R-…')` (`docs/architecture.md`
§ 7). Le rapport indique combien de fois chaque règle s'est appliquée. Une règle jamais déclenchée en
1 000 parties n'a pas été vérifiée : on ajoute un scénario ciblé (niveau 2) ou on oriente les bots vers elle.

**Quand** : à la fin de chaque étape de règles (DoD : 0 violation sur au moins 1 000 parties, couverture
complète des règles de l'étape) et après toute modification du moteur. `npm run test` en contient une
version courte (200 parties) pour rester rapide.

**Quand elle trouve un bug** : la sauvegarde d'échec se rejoue telle quelle (`restore`). Claude en fait un
test de régression (niveau 4), corrige le moteur, puis relance la vérification. Pour regarder la partie
fautive à l'écran : visionneuse `/replay` (étape « Partie complète »), qui la fait défiler pas à pas.

**Limite** : elle prouve que le moteur respecte les règles **telles que la spec, les invariants et les
oracles les décrivent**. Une règle mal comprise dans la spec reste fausse partout : d'où la spec validée par
l'auteur (étape 4) et les cas `T-…` qu'il relit.

## 3. Outils et commandes

| Commande                                            | Usage                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------ |
| `npm run test`                                      | toute la suite, une passe (dont la vérification courte)                  |
| `npm run test:watch`                                | relance à chaque sauvegarde                                              |
| `npx vitest run src/lib/engine/rules/setup.spec.ts` | un fichier                                                               |
| `npx vitest run -t "T-SETUP-03"`                    | un cas de test par son ID                                                |
| `npx vitest run --coverage src/lib/engine`          | couverture du code (après `npm i -D @vitest/coverage-v8`)                |
| `npm run verify`                                    | vérification automatique longue (par défaut 1 000 parties, graine 1)     |
| `VERIFY_GAMES=5000 VERIFY_SEED=42 npm run verify`   | idem, paramétrée (PowerShell : `$env:VERIFY_GAMES=5000; npm run verify`) |
| `npm run sim -- --games 2000 --players 3`           | simulations d'équilibrage (étape « Simulation et équilibrage »)          |

Configuration : projet Vitest `server` (généré à l'étape 0), environnement `node`, fichiers
`src/**/*.{test,spec}.{js,ts}`, `expect.requireAssertions: true` (un test sans assertion échoue). La
vérification longue est un second projet Vitest, `verify` (fichiers `src/**/*.verify.ts`), exclu de
`npm run test` et lancé par `npm run verify` (étape 2).

## 4. Organisation des fichiers

- Tests **à côté du code** : `rules/placement.ts` ↔ `rules/placement.spec.ts`.
- Un `describe` par règle : `describe('R-PLACE-02 Accès aux zones', …)`.
- Outils communs dans `src/lib/engine/testing/` (jamais importés par le code de production).
- Parties de référence (« golden ») : `src/lib/engine/testing/golden/*.json`.

## 5. Les niveaux de tests

| Niveau | Quoi                                | Exemples                                                                      | Étape                |
| ------ | ----------------------------------- | ----------------------------------------------------------------------------- | -------------------- |
| 1      | Noyau du moteur                     | RNG, validation des réponses, rejeu, annulation, sérialisation (T-CORE)       | 2                    |
| 2      | Règles, cas par cas                 | un `it` par cas `T-…` de la spec, sur un état construit par `scenario()`      | 6…N                  |
| 3      | Vérification automatique (§ 2)      | parties complètes jouées par des bots, invariants et oracles à chaque réponse | 2, puis chaque étape |
| 4      | Parties de référence et régressions | sauvegardes rejouées, empreinte finale comparée ; un bug = une sauvegarde     | 6…N                  |
| 5      | Logique d'interface pure            | sélection par cibles (T-UI-01 à 04), `GameStore` et tours d'IA (T-UI-05 à 07) | 3                    |
| 6      | IA                                  | toujours un coup légal, déterminisme, budget de temps, force relative (T-IA)  | IA adversaires       |

Facultatif : tests de composants Svelte sous **jsdom** (`*.svelte.spec.ts`, `@testing-library/svelte`),
uniquement si une logique d'affichage le justifie. Jamais de test dans un vrai navigateur.

## 6. Format des cas de test dans la spec

Dans `docs/regles/*.md`, chaque règle se termine par ses cas de test :

```markdown
#### T-PLACE-02a — Zone inaccessible sans le prérequis

- Règle : R-PLACE-02
- Étant donné : 2 joueurs ; p1 a 1 ressource X ; la zone z7 exige 3 X
- Quand : p1 doit poser un jeton
- Alors : aucune option `place:*:z7` ; `blocked` contient z7 avec la raison « Il faut au moins 3 X »
```

Traduction en code (esquisse, API exacte fixée à l'étape 2) :

```ts
import { describe, it, expect } from 'vitest';
import { scenario, optionIds, play } from '../testing/index.ts';

describe('R-PLACE-02 Accès aux zones', () => {
	it('T-PLACE-02a: zone inaccessible sans le prérequis', () => {
		const game = scenario({ players: 2, seed: 1 })
			.set((s) => {
				s.players[0].resources.x = 1;
			})
			.start();

		expect(optionIds(game).some((id) => id.endsWith(':z7'))).toBe(false);
		expect(game.pending?.blocked).toContainEqual(
			expect.objectContaining({ reason: 'Il faut au moins 3 X' })
		);
	});

	it('T-PLACE-02b: zone accessible avec le prérequis', () => {
		const game = scenario({ players: 2, seed: 1 })
			.set((s) => {
				s.players[0].resources.x = 3;
			})
			.start();

		play(game, 'place:t1:z7');
		expect(game.snapshot().zones.z7.tokens).toContain('t1');
	});
});
```

Règles de rédaction des cas :

- **Étant donné** : l'état **minimal** utile (le reste est l'état de départ standard).
- **Quand** : la ou les décisions jouées, par id d'option.
- **Alors** : options présentes / absentes, valeurs d'état, événements attendus. Des faits vérifiables, pas
  « ça marche ».
- Pour chaque règle : au moins un cas nominal, un cas limite (seuil exact, plafond, réserve vide) et un cas
  d'interdiction.

## 7. Outils de test (`src/lib/engine/testing/`)

| Outil                                                             | Rôle                                                                                                                                |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `scenario({ players, seed, config })`                             | part de la mise en place standard ; `.set(fn)` modifie l'état ; `.start(flow?)` lance le moteur (flux principal ou sous-flux donné) |
| `play(engine, ...optionIds)`                                      | répond aux décisions successives ; échoue avec un message clair si un id n'est pas proposé (liste des ids disponibles)              |
| `optionIds(engine)`                                               | ids des options de la décision en attente                                                                                           |
| `expectOptions(engine)`                                           | `.toInclude([...])`, `.toExclude([...])`, `.toEqual([...])`                                                                         |
| `events(engine, type?)`                                           | événements émis, filtrables par type                                                                                                |
| `randomBot(seed)`                                                 | bot aléatoire déterministe                                                                                                          |
| `randomPlayout({ seed, players, bot, maxDecisions, invariants })` | joue une partie complète, vérifie les invariants après chaque réponse, renvoie la sauvegarde en cas d'échec                         |
| `stateHash(state)`                                                | empreinte stable d'un état                                                                                                          |

Quand `randomPlayout` échoue, il écrit la sauvegarde dans le message d'erreur : elle se rejoue telle quelle
(`restore`) et devient un test de régression.

## 8. Invariants

Vérifiés après **chaque** réponse par la vérification automatique (§ 2).

Génériques (dès l'étape 2) :

- la partie est terminée **ou** a exactement une décision en attente, aux options non vides et aux ids
  uniques ;
- chaque option proposée, jouée sur une copie, ne lève pas d'erreur ;
- l'état est JSON-sérialisable et `restore(save())` redonne la même empreinte ;
- la partie se termine en moins de `maxDecisions` décisions (pas de boucle infinie).

Propres au jeu (définis dans la spec, étape 4) — typiquement :

- **conservation du matériel** : pour chaque type d'élément, réserve + possédé + en jeu = total fixe ;
- **bornes** : aucune ressource négative ni au-delà de son maximum, valeurs de jetons dans leur plage ;
- **unicité** : chaque élément est à un seul endroit à la fois ;
- **cohérence des cartes** : pioches + mains + éléments posés = composition du paquet.

## 9. Traçabilité règles ↔ tests

Un test Vitest (`src/lib/engine/testing/traceability.spec.ts`, ajouté à l'étape 6) lit `docs/regles/*.md`
et le code de test, puis échoue si :

- une règle `R-…` n'a aucun cas `T-…` ;
- un cas `T-…` de la spec n'apparaît dans aucun nom de test ;
- un test cite un `T-…` qui n'existe pas dans la spec.

La couverture des règles est donc vérifiée par `npm run test`, comme le reste.

## 10. Simulation et équilibrage : « est-ce que ça se joue bien ? »

Les tests disent si les règles sont **correctement** implémentées ; les simulations donnent des indices sur
le fait que le jeu **tourne bien**. Script `scripts/simulate.ts` (étape « Simulation et équilibrage ») :

- joue des milliers de parties entre IA (`normal` et `difficile`, `docs/architecture.md` § 13), graines
  connues ;
- mesure : durée (tours, décisions), condition de victoire atteinte, taux de victoire par place à table et
  par personnage, fréquence d'usage de chaque action, carte et pouvoir, parties anormalement longues ;
- produit un rapport `docs/rapports/simulation-AAAA-MM-JJ.md` avec intervalles de confiance.

Lecture : un taux de victoire très éloigné de `1 / nombre de joueurs` pour une place ou un personnage, une
carte jamais jouée, une condition de victoire jamais atteinte ou des parties interminables sont des
signaux à examiner avec de vraies parties. Les bots ne remplacent pas les joueurs humains : ils trouvent
les déséquilibres grossiers et les blocages.

## 11. Interdits

- Tests dans un navigateur (Playwright, mode browser de Vitest).
- `.skip`, `.only`, `.todo` commités ; assertions affaiblies ; snapshots régénérés sans explication.
- États complets écrits à la main (toujours `scenario()`).
- Dépendance au temps, au hasard non seedé ou à l'ordre d'exécution des tests.
