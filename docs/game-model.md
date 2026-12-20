# Contrat du moteur CULTE

Le répertoire `src/lib/engine/` est un module TypeScript strict, indépendant de Svelte, Node, du réseau, de l'IA et du stockage. [Règles et catalogue](rules.md) font partie du contrat. Les identifiants L, M, I, P et ceux des aptitudes y sont stables. Les blocs suivants spécifient des types, sans fournir d'implémentation.

## État canonique sérialisable

[createGame](../src/lib/engine/setup.ts) attend `prototype-1` pour chacun des champs `rules` et `catalog`. La configuration conserve les choix `random` et la seed d’origine. Les runes attribuées figurent dans `players` et `rng` contient l’état du générateur après distribution.

Les identifiants `Rune` restent stables pour les sauvegardes et les relectures. [Les noms affichés](../src/lib/ui/deities.ts) correspondent aux puissances du tableau 20 de la spécification.

```ts
type Seat = 0 | 1 | 2 | 3 | 4
type Color = 'red' | 'yellow' | 'green' | 'blue' | 'black'
type Rune = 'Orcus' | 'Saturne' | 'Mercure' | 'Uranus' | 'Fortuna' | 'Mars' | 'Minerve' | 'Poseidon'
type Place = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13
type Rank = 1 | 2 | 3 | 4 | 5
type CardId = string
type PieceId = string
type Family = 'miracle' | 'intrigue' | 'privilege'
type Config = {
  seed: number
  rules: string
  catalog: string
  seats: { color: Color, rune: Rune | 'random' }[]
}
type Player = {
  rune: Rune
  color: Color
  followers: number
  crowds: number
  coins: number
  invocations: 0 | 1 | 2
  hand: CardId[]
  privileges: CardId[]
  placements: number
  prayed: boolean
}
type Zone = { kind: 'stock' | 'ready' | 'ritual' }
  | { kind: 'altar', at: Place }
  | { kind: 'board', at: Place, stake: number, boost: number }
type Piece = { seat: Seat, value: Rank | 'patriarch', zone: Zone }
type Crown = { owner: Seat, sinceTurn: number, spent: boolean } | null
type Contest = {
  at: Place
  control: Seat | null
  invert: boolean
  blocked: boolean
  result: null | {
    eligible: Seat[]
    influence: number[]
    winner: Seat | null
    usedCommunity: Seat[]
  }
}
type GameState = {
  config: Config
  revision: number
  rng: number
  turn: number
  first: Seat
  lastWinner: Seat | null
  celebrating: Seat | null
  players: Player[]
  pieces: Record<PieceId, Piece>
  piles: Record<Family, CardId[]>
  market: [CardId | null, CardId | null, CardId | null]
  supremacy: Crown
  contest: Contest | null
  stack: Frame[]
  outcome: null | { winner: Seat, ways: ('altars' | 'crowds' | 'invocations')[] }
}
```

- Sièges contigus dès 0. Un identifiant de pièce est immuable, par exemple `0:3:b` (copie a/b/c) ou `1:P`. La figurine ne peut être ni en stock ni en Autel. Aucune duplication de listes de pièces. Une mise vaut 0 ou le numéro de destination (3–13).
- Catalogue immuable chargé par version. ID de carte M1a…M7d, I1a…I11d, P1-07…P1-13, P2-04…06, P3-01…13 sauf 04, P4-01…08 dans l'ordre du tableau, P5, P6, P7. Suprématie utilise l'ID spécial SUP. Le catalogue porte famille, type d'effet, sceau, valeur de vente, paramètres de gain, prix, bonus, lieux ou rang selon le type. Sommet = index 0. Le tableau des cartes révélées en attente appartient à la pile de résolution, hors pioches.
- Dériver face de `invocations > 0`, PD de la table, posture couchée de `prayed` avant Résolution, force et présence des zones. Banque = 100 moins soldes et mises, Foules libres = 16 moins possessions, Fidèles libres = 9 moins solde par couleur. Noms, humains, difficulté, heure, connexion et [thèmes par joueur](themes.md) vivent hors moteur. Changer de thème n’émet aucune action ou événement de jeu et ne modifie ni la projection autorisée, ni la révision, ni les générateurs aléatoires.
- `turn` démarre à 1, `revision` à 0. Un historique extérieur conserve config complète et chaque action acceptée, y compris les réponses privées. Événements ordonnés dérivés à chaque transition, exclus du calcul des actions.

## Protocole de décision

À l’étape 3.4, [createDecisionEngine](../src/lib/engine/transition.ts) reçoit deux fonctions pures. `options` associe chaque décision possible à son exécution. `advance` traite un cadre automatique ou une file épuisée. Les tests injectent des scénarios synthétiques. En 3.5, `createDecisionEngine(intentionRules(effect, next))` relie [l’Intention et la Prière](../src/lib/engine/intention.ts) aux [transactions](../src/lib/engine/trade.ts). Pour chaque Lieu accessible par les Foules, `effect` reçoit l’état avec les transactions au sommet, le siège et le Lieu. Il renvoie `null` si le bénéfice est irréalisable, sinon une fonction pure exécutée uniquement après le choix. Les autres cadres, dont `scan(1)` après la dernière transaction, sont délégués à `next`. Les tests isolent ces deux dépendances en attendant les étapes 3.6 à 3.10.

L’instance fournit les méthodes ci-dessous, ainsi que `replay({ config, actions })` depuis la distribution et `resume(state, actions)` depuis une sauvegarde. Dans ce dernier cas, fournir uniquement les actions restantes, à partir de la révision sauvegardée. Les deux méthodes retournent l’état final et les événements de la séquence parcourue. Le contrôleur conserve le journal privé en ajoutant chaque action après acceptation, y compris les choix intermédiaires. Les fonctions d’exécution restent hors du journal et de l’état.

```ts
type EffectId = string
type Choice = { field: 'piece' | 'card' | 'place' | 'variant' | 'amount' | 'slot' | 'altar',
                value: string | number }
type Start =
  | { kind: 'celebrate', reward: 'miracles' | 'followers' | 'intrigues' | 'priest' | 'coins', rank?: Rank }
  | { kind: 'declineCelebration' | 'pray' | 'skipPrayer' | 'endTrade' | 'pass' | 'declineEffect' }
  | { kind: 'preach', piece: PieceId, at: Place }
  | { kind: 'prayerEffect' | 'takeEffect', at: Place }
  | { kind: 'sell' | 'play', card: CardId }
  | { kind: 'buy', slot: 0 | 1 | 2 }
  | { kind: 'ability', id: EffectId }
type Decision = Start
  | { kind: 'pick', choice: Choice }
  | { kind: 'finishSelection' }
  | { kind: 'give' | 'keep', card: CardId }
  | { kind: 'loseAltar', piece: PieceId }
type Action = { actor: Seat, revision: number, decision: Decision }
type Frame =
  | { kind: 'celebration' | 'intention' | 'prayer' | 'trade' | 'round' | 'winner' | 'community',
      queue: Seat[] }
  | { kind: 'select', actor: Seat, source: Start | 'revealed', id: EffectId, picked: Choice[] }
  | { kind: 'give', queue: Seat[], to: Seat, handOnly: boolean }
  | { kind: 'loseAltar', actor: Seat }
  | { kind: 'keep', actor: Seat, drawn: CardId[] }
  | { kind: 'resolve', actor: Seat, id: EffectId, held: CardId[],
      picked: Choice[], step: number, remaining: number }
  | { kind: 'offer', role: 'winner' | 'community', actor: Seat }
  | { kind: 'scan', next: number }
  | { kind: 'cleanup' | 'endTurn' }
type PublicScore = {
  winner: Seat | null, priority: 'control' | 'stake' | 'inverted' | 'influence',
  blocked: boolean, standings: { seat: Seat, influence: number, power: number }[]
}
type EventRecord = {
  code: string, values: (number | string)[], audience: 'public' | Seat[], score?: PublicScore
}
declare function createGame(config: Config): GameState
declare function getLegalActions(state: GameState): readonly Action[]
declare function applyAction(state: GameState, action: Action): GameState
declare function transition(state: GameState, action: Action):
  { state: GameState, events: EventRecord[] }
```

L’événement public `score` conserve le vainqueur, la priorité appliquée, le blocage éventuel et les valeurs des candidats au décompte. Cette copie permet de relire le résultat après les bénéfices et le nettoyage. Elle ne contient aucune carte et ne participe à aucune décision.

`applyAction` retourne exactement l'état de `transition`. Ni mutation d'entrée, ni lecture de l'heure ou de valeurs globales. Au sommet de la pile (dernier élément) le décideur est `actor` ou le premier siège de `queue`. Un état exposé est terminal ou attend exactement un décideur avec au moins une option. Le siège, la révision, le type, les champs autorisés et les valeurs doivent correspondre à une option légale. Sinon lever `IllegalAction` sans mutation, événement, débit, avance de seed ni révision. Incrémenter une fois par décision acceptée, jamais pour les transitions internes.

| Fenêtre | Décisions et suite |
|---|---|
| Ouverture | `celebrate` avec un gain disponible (rang uniquement pour le jeton) ou `declineCelebration`. Sans détenteur éligible, avancer. |
| Intention | `preach` applique R03 et replace ce siège en queue. `pray` marque la prière, retire définitivement le siège de la ronde, empile transactions puis bénéfice. |
| Prière | `prayerEffect` pour chaque L1–9 accessible ayant une réalisation, ou `skipPrayer`. Un bénéfice, aucun décompte. Sans choix d'effet aller aux transactions. |
| Transactions | `sell` et `buy` appliquent R03 et rouvrent cette fenêtre. `endTrade` reprend la file d'Intention. |
| Ronde | `play` pour M1–7 ou I1–11, `ability` pour l'une des deux aptitudes R09 courantes, ou `pass`. Retirer le décideur de la file une seule fois. Tout effet imbriqué se termine avant la reprise. |
| Vainqueur et Communauté | `takeEffect` du seul Lieu courant avec une réalisation ou `declineEffect`. Marquer l'usage de Communauté en cas d'acceptation. Sans réalisation, refus automatique, annoncer l'échec de seuil à L13. |
| Paramètres | `pick` ajoute une valeur à une sélection privée. `finishSelection` clôt uniquement le choix variable N3 dès 4. Quand tous les champs sont connus, engager l'effet. |
| Réponse obligatoire | `give` transfère la carte du répondant. `loseAltar` choisit le support à détruire pour I3. `keep` garde une des deux cartes de L11 et repose l'autre dessus. Aucun droit de passer. |

### Paramètres d'effets

Les choix sont séquentiels pour éviter d'énumérer toutes les combinaisons de 9 cartes. Ne proposer un préfixe que s'il existe une suite légale. Tester sur une projection temporaire des coûts avant de proposer une cible. Aucun débit avant la dernière sélection préalable. L'interface peut préparer ses choix hors ligne sur une copie de la vue des options autorisées ou demander les choix un à un. Une décision acceptée est irrévocable. Les réponses et révélations postérieures au paiement sont obligatoires.

| Source | Champs ordonnés à demander, les autres effets sont directs |
|---|---|
| L2, L5, L7, L8, L9, L10 | L2 pièce puis destination (prix implicite). L5 variante gain ou hausse, puis jeton si hausse. L7 jeton sur plateau. L8 coût 5 ou 11 puis jeton. L9 coût 5 ou 11. L10 emplacement 0–2. |
| M1–M7 | M1, M3, M4, M5 pièce. M2 pièce puis destination. M7 variante Fidèles ou Pièces. M6 direct. |
| I1–I11 | I7 Privilège adverse si transfert, I9 porteur. I3 et I6 créent des réponses après engagement. Aucune autre cible discrétionnaire. |
| Coûts R09 | Sélectionner la pièce du Rituel ou sacrifice individuel, ou les cartes distinctes à défausser dans l'ordre désiré. N1 montant 1–5. Les montants fixes, S2 et les critères de propriétaire sont automatiques. |
| R09 après choix du coût | O2, S1, S2, E1, N2, PSE4 jeton ou figurine selon R09. F2 emplacement. MARS2 jetons restitués. N3 Prêtres distincts. Pour les ensembles sans ordre, IDs croissants et assez de choix restants. |
| MARS1, MARS4, PSE2 | Carte distincte encore en main, puis ses paramètres selon M/I. Tester après coût, y compris baisse de force ou de Fidèles. Carte résolue avec ses passifs avant la suite de l'aptitude. |
| F3 | Après sacrifice, révéler une seule carte. Si jouable, imposer ses paramètres puis réponses. Sinon remettre dessous. Décrémenter le compteur après remise, continuer jusqu'à zéro. |

Aucun choix libre de montant hors tableau. Les différences de coût et de cible s'évaluent selon [R05 à R09](rules.md). Pour une défausse multiple utiliser un compteur par famille et tester la faisabilité des contraintes restantes, sans construire toutes les permutations. L'ordre des cartes au sein d'une même pile peut influencer F1. Préserver cet ordre.

### Pile de résolution

1. Initialiser une file horaire de sièges actifs pour l'Intention, puis empiler l'ouverture éventuelle. Vider les cadres terminés. À la fin des transactions du dernier siège, passer à `scan(1)`.
2. `scan(n)` saute les Lieux non activés. Pour un Lieu actif, créer le concours et empiler au-dessus de `scan(n+1)` le nettoyage puis la ronde. Une ronde vidée fige le résultat R04 et empile les Communautés puis le vainqueur si non bloqué. Chaque effet consomme son entrée avant de suspendre la file. Le nettoyage verse les Aumônes et libère les pièces.
3. `resolve` conserve le programme par ID, l'étape, les cartes en cours et les paramètres. Une carte quitte sa main à l'engagement, après évaluation du maximum de I3. Pour un don, figer la file des victimes, ignorer celles sans carte admissible, dépiler au dernier transfert. Un effet suspendu ne redémarre jamais. Pour L11, les cartes en attente ne sont dans aucune main. Ne jamais exposer les options d'un autre siège.
4. Exemple — Athéisme lance PSE2 avec I6. Après paiement, I6 attend les dons en ordre PJ. Le dernier don remet I6 sous la pile, déclenche éventuellement Exilés, puis Athéisme pioche et gagne 3. La ronde reprend au siège suivant, même si ce siège vient de donner.
5. `scan(14)` exécute R06. En cas de victoire, pile vide, résultat permanent et `getLegalActions` vide. Sinon nouvelle ouverture. La normalisation automatique ne traverse jamais une décision volontaire de Prier ou de passer une ronde. L'adaptateur peut soumettre une unique option forcée et doit alors la journaliser.

### Résolution à l’étape 3.6

Dans `intentionRules(effect, roundRules(actions, effect, next))`, la [ronde](../src/lib/engine/round.ts) fournit le passage et demande à `actions` les cartes et aptitudes du siège. Le siège est déjà retiré de la file transmise à cette fonction. Une sélection ou une réponse peut ainsi suspendre la ronde sans permettre un second passage.

Le [décompte](../src/lib/engine/contest.ts) fige les présences et les Influences et libère les mises. Le cadre automatique `offer` vérifie chaque bénéfice à son arrivée au sommet de la pile. Son champ `actor` désigne le bénéficiaire potentiel. Seuls les cadres `winner` et `community` ouvrent le choix d’accepter ou de refuser. L’exécuteur applique l’effet à l’état reçu lors de l’acceptation, où la Communauté éventuelle est déjà marquée comme utilisée. Après le dernier Lieu occupé, le moteur passe au cadre automatique `endTurn`.

### Premiers bénéfices et Célébration (3.7)

`createDecisionEngine(placeRules(actions, next))` utilise les mêmes [bénéfices](../src/lib/engine/places.ts) en Prière, pour le vainqueur et pour les Communautés. Les Ruines, les Taudis, le Forum et le Marché appliquent leur effet dès l’acceptation. Aux Temples, `pick` choisit la variante `gain` ou `upgrade`. Seule la hausse demande ensuite un `pick` de champ `piece`. La sélection conserve son origine et reprend les transactions ou la résolution après le dernier choix.

À la création de partie et après la remise à zéro d’un tour, `openTurn` prépare la file d’Intention et propose la [Célébration](../src/lib/engine/supremacy.ts) au seul détenteur éligible. Le Forum date chaque nouvelle acquisition du tour courant. Le siège qui a célébré reste mémorisé indépendamment du détenteur de la carte. Les réponses imposées suivent leurs propres files.

### Bas-fonds (3.8)

En Prière, après une victoire ou par Communauté, les [Bas-fonds](../src/lib/engine/stakes.ts) demandent deux choix. Le premier `pick` de champ `piece` conserve l’identifiant du Prêtre dans la sélection privée. Le second, de champ `place`, donne un numéro de 3 à 13 dans la limite du solde. Ce choix engage le paiement et le déplacement ensemble. Une collision rend immédiatement les deux Prêtres disponibles et libère les deux mises, avant la reprise de la fenêtre suivante.

La mise est portée uniquement par la zone du Prêtre. Un échange sur place la préserve. Un déplacement ordinaire, un retrait ou une conversion en Autel la libère. Pour Traquenard, `claimStake` retire le porteur du Lieu actif et transfère exactement sa mise. Le décompte existant départage le contrôle, le porteur et le Calice avant de libérer la mise restante.

### Construction et progression (3.9)

Aux [Artisans](../src/lib/engine/altars.ts), le choix `piece` désigne le jeton à retourner. La Prière autorise les treize Lieux. En résolution, le Lieu actif et les suivants restent accessibles. Le paiement de 5 Pièces et la conversion en Autel sont simultanés.

À [l’Académie et au Port](../src/lib/engine/places.ts), le champ `amount` indique le prix en Pièces (5 ou 11). Le Port accorde immédiatement 2 ou 4 Fidèles dans la limite de neuf. À l’Académie, seuls les tarifs ayant au moins une cible réalisable sont proposés. Le prix choisi reste dans la sélection privée jusqu’au choix `piece`, qui engage le paiement et la hausse de 2 ou 4 ensemble. Les Temples et l’Académie partagent le contrôle des cibles et du stock.

### Derniers Lieux (3.10)

Le [Palais](../src/lib/engine/places.ts) propose uniquement les emplacements occupés. Le choix `slot` transfère immédiatement le Privilège sans paiement ni remplacement. Le [Quartier noble](../src/lib/engine/draw.ts) met les deux premières Intrigues en attente dans le cadre privé `keep`. Les identifiants tirés et la carte gardée figurent uniquement dans les événements adressés au bénéficiaire. La carte écartée revient au sommet avant le choix de la Communauté. Une carte unique rejoint directement la main. Une pile vide exclut le bénéfice.

La Caserne vérifie les 2 Fidèles et la disponibilité d’une Foule à chaque offre. La Faille compare l’Influence figée du bénéficiaire à la PD de sa propre face, y compris pour un contrôleur ou une Communauté. Une Invocation acceptée incrémente le compteur immédiatement. Le contrôle de la victoire reste à la clôture du tour (3.11).

### Clôture et reprise (3.11)

`createDecisionEngine(placeRules())` permet d’enchaîner les tours et de rejouer le journal depuis la distribution. La ronde propose par défaut les Miracles, les Intrigues et les aptitudes réalisables des runes déjà intégrées, ainsi que le passage. Les tests peuvent injecter des actions de ronde et isoler la clôture via le paramètre `next`.

La [fin de tour](../src/lib/engine/endTurn.ts) examine tous les sièges, célébrant compris, après le dernier nettoyage. Si plusieurs joueurs remplissent au moins une condition, celui dont la PD actuelle est la plus élevée gagne. Le moteur consigne toutes ses voies dans `outcome`, vide la pile et émet `victory`. Le marché et les Rituels restent dans leur état final.

Sans victoire, un marché incomplet rend les cartes visibles sous la pile de gauche à droite avant de remplir jusqu’à trois emplacements. Les Prêtres en Rituel redeviennent disponibles. Le dernier vainqueur prend la main, ou le PJ précédent la conserve. Le moteur efface `lastWinner`, les compteurs de poses, les prières et le siège célébrant, puis ouvre le tour suivant avec une éventuelle Célébration. L’événement `turnStarted` indique le numéro de tour et le PJ. La clôture ne consomme ni décision supplémentaire ni tirage aléatoire.

### Cartes et coûts (3.12)

`createDecisionEngine(placeRules(cardActions(effect)))` relie le [jeu des cartes](../src/lib/engine/cards.ts) à la ronde. Le moteur vérifie l’origine et le sceau. La fonction `effect` examine les conditions et les cibles avant la sortie de main, puis renvoie un exécuteur ou `null`. Duplicité réserve une autre carte scellée après paiement. Une révélation sans jeu remet directement l’Intrigue sous la pile.

À l’engagement, le cadre automatique `resolve` identifié par `playedCard` détient la carte pendant les réponses. À la reprise, la carte rejoint le dessous de sa pile puis le moteur consulte les [Privilèges](../src/lib/engine/privileges.ts) que détient alors l’auteur du jeu. Exilés et Magus aulique interviennent avant la suite d’une aptitude. Ni une vente, ni une défausse, ni une simple révélation ne passent par cette résolution.

Pour un [coût mixte](../src/lib/engine/costs.ts), `discardPlan` prépare les choix ordonnés. `payCost` renvoie un état projeté ou `null` si le paiement intégral échoue. L’appelant vérifie sur cette projection la suite du choix et ne conserve le paiement qu’à la dernière sélection préalable. Chaque famille conserve son ordre de défausse. La Suprématie revient en réserve.

### Miracles (3.13)

Les [sept Miracles](../src/lib/engine/miracles.ts) utilisent la face actuelle du joueur. Pendant la ronde, `play` consomme le passage du siège. M6 se résout immédiatement. Pour les autres Miracles, le cadre privé `select` conserve la carte en main jusqu’au dernier choix obligatoire. Le moteur vérifie qu’il existe au moins une réalisation avant de proposer la carte. Pour M2, le siège choisit d’abord le Prêtre, puis le numéro de destination. Pour M7, le champ `variant` vaut `followers` ou `coins`. Les valeurs de M3 et M7 proviennent du catalogue provisoire `prototype-1`.

La dernière sélection engage la carte, applique l’effet, puis rend la main au programme commun de remise sous la pile et de déclenchement des passifs. M1 et M2 vérifient le seuil sans Personnalité. Prêcher vérifie le seuil avant de débiter le coût de pose. Seul Prêcher augmente le rang et entraîne les Dîmes. M4 vérifie la banque après la libération éventuelle de la mise.

### Intrigues de ressources et réponses (3.14)

Les [Intrigues I1 à I7](../src/lib/engine/intrigues.ts) exigent un maximum unique pour Chantage, Complot déjoué et Intimidation. Complot déjoué compare les tailles des mains avant l’engagement. Intimidation compare les forces des Patriarches, quelle que soit leur zone. Si un rival domine, le choix privé `pick` de champ `card` précède le transfert public de son Privilège. Exilés peut ainsi récompenser l’Intrigue qui vient de le transférer.

Les [réponses imposées](../src/lib/engine/responses.ts) suspendent la résolution de la carte. Pour Complot déjoué, la victime choisit un de ses Autels sur le plateau si elle en possède. Pour Larcin, le cadre `give` mémorise les donneurs encore attendus dans l’ordre horaire depuis le PJ, célébrant inclus si admissible. Seules les cartes de main sont proposées. Le détail de chaque don est réservé aux deux sièges concernés. La dernière réponse dépile le cadre, permettant la remise de la carte sous la pile et le déclenchement éventuel du passif avant la reprise de la ronde.

### Intrigues de contrôle (3.15)

Vandalisme exige au moins un Autel sur le Lieu actif et aucun sur les Lieux suivants. Il détruit tous les Autels locaux, y compris ceux en Célébration. Pour Traquenard, le choix privé `pick` de champ `piece` désigne un porteur de mise du Lieu avant l’engagement de la carte. Le joueur récupère la mise même si la banque est vide.

Inquisition ne peut bloquer le même Lieu qu’une fois. Elle supprime les bénéfices, les Communautés et les aumônes, mais conserve le vainqueur pour la désignation du Premier Joueur. Prise de contrôle libère immédiatement les Prêtres du Lieu avec perte des mises et bonus locaux. Les Autels restent en place. Tant que la ronde est ouverte, même après le départ du dernier Prêtre, la dernière Prise de contrôle détermine le [vainqueur](../src/lib/engine/contest.ts) avant les mises et le Calice de clarté.

### Anubis et Cthulhu (3.16)

La [ronde](../src/lib/engine/abilities/index.ts) propose les aptitudes de la face courante. Les choix de sacrifice, de cible et de défausse restent privés jusqu’à l’engagement. Pour le Rituel des Abysses, le moteur ne propose un sacrifice que si au moins un jeton local peut ensuite être amélioré. Sanctification rend automatiquement tous les jetons disponibles et conserve le Patriarche.

[Anubis](../src/lib/engine/abilities/orcus.ts) compte les Prêtres du Lieu pour le Rite d’initiation et ses seuls Prêtres disponibles pour Résurrection. Cette dernière débite les deux Fidèles même si le gain échoue (A15). Pour Momification, si la pile de Miracles est vide, le moteur exige au moins une Foule à retirer en Lumière.

[Cthulhu](../src/lib/engine/abilities/saturne.ts) paie la Volonté de l’Ancien avant les pertes et les [dons obligatoires](../src/lib/engine/responses.ts). La file part du Premier Joueur et inclut le célébrant admissible. Seuls les détenteurs de cartes répondent. Les transferts de Privilèges et de Suprématie sont publics, les dons de main restent privés entre les deux sièges.

### Aptitudes et projections (3.17 à 3.20)

Fafnir vérifie la pile après défausse avant de révéler une Intrigue. Janus applique le Calice de clarté au classement et garde le gain de Fidèle même si un porteur ou une Prise de contrôle l’emporte. Le Calice de la folie sélectionne neuf cartes une par une.

Les [jeux imbriqués](../src/lib/engine/abilities/nested.ts) de Tiamat et Athéisme recalculent les paramètres sur le coût projeté avant de l’engager. Nirriti consomme au plus trois révélations. Le cadre parent reprend après les réponses, la remise sous la pile et les passifs de la carte courante. Une Intrigue impossible rejoint directement le dessous. Arachné clôt son ensemble ordonné de quatre Prêtres ou plus avec `finishSelection`.

La [vue par siège](../src/lib/engine/view.ts) et les [événements filtrés](../src/lib/engine/events.ts) acceptent aussi `null` pour le public. Le moteur de décision complet est exporté sous le nom `engine`. Les [projections de choix](../src/lib/engine/preview.ts) utilisent uniquement la vue du décideur et anonymisent les pioches.

## Déterminisme et conservation

- Seed entière non signée 32 bits. Générateur xorshift32, zéro initial remplacé par 1. Pour chaque tirage appliquer en ordre XOR avec décalage gauche 13, XOR avec décalage droit logique 17, XOR avec décalage gauche 5, ramener en uint32. Seed 1 donne 270369, 67634689, 2647435461. Pour une borne b, rejeter x supérieur à b × partie entière de (4294967295 / b), prendre (x − 1) modulo b.
- Runes libres dans l'ordre du tableau de PD après retrait des choix fixes. Si choix aléatoires, mélanger les libres et attribuer depuis le début par siège. Puis mélanger M, P et I dans cet ordre, IDs triés en ASCII, Fisher–Yates de la fin vers 1 avec tirage de 0 à i inclus. Distribuer le marché. Nulle autre consommation implicite. Ordre des actions par représentation JSON à clés triées récursivement, comparaison UTF-16 sans locale. Rejouer sans appeler l'IA.
- Échange B3 — pour chaque couleur, traiter ensemble stock et supports d'Autels comme une réserve mobilisable. À chaque besoin, utiliser d'abord le stock libre de la valeur voulue. S'il manque des exemplaires, libérer les supports nécessaires par Lieu croissant et les remplacer par le plus petit jeton libre non requis. Préserver les supports non concernés. Pour un lot, déduire d'abord toutes les demandes et vérifier assez de jetons résiduels pour couvrir les Autels. Départager les copies par ID. Ne pas prendre de Prêtre disponible pour un support. Les substitutions sans impact de jeu sont ainsi équivalentes. En cas d'échec, aucune mutation partielle.
- Vérifier après chaque transition que chaque support, figurine et carte est dans une seule zone, que les quantités R01 sont conservées (inclus cartes en attente), qu'aucun solde n'est négatif et qu'aucune mise ne voyage. Pas de JSON non fini, de fonction ni de référence circulaire.
- Projection `viewFor(state, seat)` commune à l'IA, l'UI et au réseau. Public — plateau, ressources, supports et disponibilités par valeur, impacts, marché, tailles par famille, piles en nombres, actions déjà révélées et décideur. Privé — main et sélections du seul siège, options si décideur, cartes de L11 pour lui seul. Aucun ordre des piles, seed, historique privé adverse ni choix encore secret. Un don de main est visible en détail par les deux parties seulement.
