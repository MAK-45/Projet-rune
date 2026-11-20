# Interface : principes UI/UX

But : jouer **vite**. Le joueur ne calcule rien et ne connaît pas les règles par cœur : à chaque instant,
l'écran lui montre la question posée, les choix possibles en surbrillance, et tout ce que les autres joueurs
possèdent. Ce document ne contient aucune règle du jeu.

## 1. Principes

1. **Le moteur décide, l'interface montre.** Légalité, coûts, résultats, textes : tout vient du moteur
   (`docs/architecture.md` § 5). Un composant qui calcule une règle est un bug.
2. **Une seule question à la fois, toujours visible** : qui doit jouer, quoi, et les options.
3. **Tout est automatique sauf les choix.** Résolutions, gains, passages de phase et de tour s'enchaînent
   seuls, avec un récapitulatif dans le journal.
4. **Tout ce qui est public est visible sans clic** (§ 7).
5. **Rien n'est irréversible par erreur** : « Annuler » tant qu'aucune information cachée n'a été révélée
   (§ 9).
6. **Humains d'abord** : l'interface est faite pour de vrais joueurs ; les IA occupent les places libres
   (§ 14). La vérification automatique par bots ne passe pas par l'interface.

## 2. Anatomie de l'écran

| Zone          | Contenu                                                                                             |
| ------------- | --------------------------------------------------------------------------------------------------- |
| `TurnHeader`  | tour, phase, joueur actif (à sa couleur), question en cours (`pending.prompt`)                      |
| `Board`       | les zones du plateau dans leur ordre de résolution ; jetons et éléments posés ; zone active         |
| `PlayerPanel` | un panneau par joueur, le joueur actif en tête et déplié (§ 7)                                      |
| `ActionBar`   | options de la décision en cours, regroupées (`option.group`), « Annuler la sélection », « Valider » |
| `Hand`        | main du joueur qui décide (ou de tous, en mode « tout visible »)                                    |
| `GameLog`     | journal des événements, groupé par tour                                                             |

Disposition de référence : voir l'étape 1 de `PLAN.md`.

## 3. Le cycle d'interaction

```
moteur : avance seul ──► décision en attente (joueur, question, options + cibles)
   ▲                                   │
   │                                   ▼
   │                UI : surligne les cibles, affiche les options
   │                                   │
   │          survol d'une option ⇒ ses cibles en « aperçu »
   │          clic sur une cible  ⇒ les options se réduisent (§ 5)
   │          clic sur une option ⇒ réponse immédiate
   │                                   │
   └──────── game.answer(optionIds) ◄──┘
```

Après chaque réponse, le moteur enchaîne tout ce qui est automatique ; l'UI affiche le résultat (journal,
animations courtes) et la décision suivante.

## 4. Surbrillance : états normalisés

Chaque élément cliquable du plateau (zone, jeton, carte, joueur, emplacement) a une clé `kind:id`
identique à une `TargetRef` du moteur. Son état visuel se déduit de la décision en cours :

| Classe          | Quand                                                           | Rendu (défini par la charte, étape 1)           |
| --------------- | --------------------------------------------------------------- | ----------------------------------------------- |
| `is-selectable` | l'élément est la cible d'au moins une option restante           | contour lumineux, pulsation douce, curseur main |
| `is-preview`    | une option qui le cible est survolée (ou focalisée au clavier)  | halo renforcé ; le reste du plateau s'atténue   |
| `is-selected`   | déjà cliqué dans la sélection en cours                          | contour plein, coche                            |
| `is-blocked`    | visible mais impossible (`pending.blocked`)                     | grisé ; infobulle avec la raison du moteur      |
| `is-active`     | élément en cours de résolution (zone active, joueur qui décide) | bordure distincte, indépendante de la sélection |

- Les classes se cumulent (`is-active is-selectable`).
- Seul le **joueur qui décide** voit ses cibles sélectionnables ; en mode écran partagé, c'est lui qui a la
  main.
- Survol d'un `PlayerPanel` : les éléments de ce joueur ressortent sur le plateau, les autres s'atténuent.

## 5. Sélection par cibles

Les options sont atomiques (`place:t12:z4` cible `[token:t12, zone:z4]`). L'UI permet de les choisir en
cliquant les cibles, dans n'importe quel ordre. Fonctions pures de `src/lib/game/selection.ts` :

```ts
// Cibles encore cliquables compte tenu de la sélection
selectableTargets(options: Option[], selection: TargetRef[]): TargetRef[];
// Options compatibles avec la sélection (toutes les cibles sélectionnées y figurent)
narrow(options: Option[], selection: TargetRef[]): Option[];
// Option à jouer si la sélection est terminée, sinon null
resolveSelection(decision: PendingDecision, selection: TargetRef[]): Option | null;
```

Algorithme :

1. Sélection vide ⇒ toutes les options sont candidates ; sont `is-selectable` toutes leurs cibles.
2. Clic sur une cible `is-selectable` ⇒ ajoutée à la sélection ; candidates = options contenant **toutes**
   les cibles sélectionnées. Clic sur une cible non sélectionnable ⇒ rien.
3. Une seule candidate et `confirm` faux ⇒ elle est jouée. `confirm` vrai ⇒ le bouton « Valider »
   s'allume.
4. Clic sur un bouton d'option de l'`ActionBar` ⇒ réponse immédiate (raccourci de tout ce qui précède).
5. Échap ou « Annuler la sélection » ⇒ sélection vide.
6. **Choix multiple** (`select.max > 1`) : les clics cochent ou décochent des options ; compteur
   « 2 / 3 » ; « Valider » actif quand `min ≤ n ≤ max`.
7. Option sans cible (`pass`, « Terminer ») : uniquement en bouton.

## 6. Automatisation et rythme

- **Passage automatique** : quand la seule option possible est « Passer » (ou toute option unique marquée
  `auto` par le moteur), elle est jouée sans demander. Réglage par joueur « toujours me demander »
  (transmis au moteur, `docs/architecture.md` § 7).
- **Enchaînements** : les étapes sans choix défilent seules. Chaque résolution produit une ligne de
  journal chiffrée (ex. « Zone 4 : Rouge 9, Bleu 7 → Rouge l'emporte ») et une animation courte.
- **Vitesse** : instantané / normal / lent (réglage). En « lent », une pause après chaque résolution
  importante permet de suivre ; `prefers-reduced-motion` force l'instantané.
- **Aperçu des conséquences** : survoler une option affiche son `hint` (coût, gain attendu) ; l'UI ne
  devine jamais une conséquence que le moteur n'a pas fournie.

## 7. Informations toujours visibles

Exigence : chacun voit **facilement** ce que possèdent les autres. Pour chaque joueur, le `PlayerPanel`
montre en permanence, sans clic :

- couleur, nom, marqueurs d'état : **actif**, **premier joueur**, **a passé** ;
- personnage / divinité jouée, sa face ou son état actuel, ses pouvoirs (texte complet au survol) ;
- toutes ses ressources, avec maximum éventuel (« 6 / 9 ») ;
- ses jetons disponibles et leurs valeurs ; ses éléments posés sont visibles sur le plateau à sa couleur ;
- valeurs calculées utiles (puissance, influence, score…) **fournies par la vue** du moteur ;
- ses cartes publiques (posées devant lui) ;
- le **nombre** de cartes en main, et leur contenu en mode « tout visible » ;
- sa **progression vers chaque condition de victoire** (jauges « 3 / 5 »), pour voir d'un coup d'œil qui
  menace de gagner.

Le panneau du joueur actif est déplié ; les autres sont compacts mais gardent toutes ces informations
lisibles (icônes + nombres).

## 8. Journal

- Ordre chronologique, groupé par tour puis par phase ; dernière entrée visible sans défilement.
- Chaque ligne commence par la pastille de couleur du joueur concerné.
- Filtre par joueur ; survol d'une ligne ⇒ surligne les éléments concernés si encore présents.
- Les lignes viennent du moteur (`GameEvent.text`) : l'UI ne rédige rien.

## 9. Annulation

- « Annuler » (et Ctrl+Z) revient avant la dernière décision humaine (le moteur rejoue la partie).
- Impossible au-delà d'une **barrière** (information cachée révélée : pioche, carte retournée) ; le bouton
  est alors désactivé avec l'explication en infobulle.

## 10. Information cachée et écran partagé (question Q1 de `PLAN.md`)

- **Mode « tout visible »** : les mains de tous les **humains** sont affichées. Le plus rapide entre amis
  autour d'un écran ou pour apprendre.
- **Mode « écran partagé masqué »** : seule la main du joueur humain qui décide est visible ; quand la main
  passe à un autre humain, un écran « Au tour de Bleu — cliquer pour afficher » masque tout le plateau.
- Les mains des **IA** sont toujours cachées (sauf mode « apprentissage » choisi explicitement) : l'IA ne voit
  pas vos cartes, vous ne voyez pas les siennes.
- Un seul humain contre des IA : pas d'écran de passage, sa main est toujours visible.
- Le mode se choisit à la création de la partie (étape « Partie complète ») ; la démo de l'étape 3 utilise
  « tout visible ».

## 11. Clavier et accessibilité

- Raccourcis : `1`–`9` options de l'`ActionBar`, `Entrée` valider, `Échap` vider la sélection,
  `Ctrl+Z` annuler, `Tab` parcourt les cibles sélectionnables.
- Focus toujours visible ; la question en cours et les nouvelles lignes du journal sont annoncées
  (`aria-live="polite"`).
- Couleurs de joueur doublées d'une initiale ou d'un motif (daltonisme) ; contrastes AA (≥ 4.5:1 pour le
  texte).
- Aucune information transmise par la couleur seule ; aucune action uniquement au survol.

## 12. Écrans visés (question Q3)

- Cible initiale : ordinateur et tablette en paysage, largeur ≥ 1024 px.
- En dessous : le plateau passe au-dessus, panneaux joueurs en bandeau défilant (à préciser si Q3 inclut
  le mobile).

## 13. Textes

- Tout en français. Les textes de règles (questions, options, raisons de blocage, journal) viennent du
  moteur ; l'UI ne contient que des libellés génériques (« Valider », « Annuler », « Nouvelle partie »).
- Nombres toujours affichés en chiffres, avec l'icône de la ressource.

## 14. Joueurs humains et IA à la même table

Le jeu se joue **entre vrais joueurs humains** (à tour de rôle sur un même écran) et/ou **contre des IA**
(une partie solo = 1 humain + des IA). Chaque place se règle à la création de la partie : « Humain » ou
« IA — Facile / Normal / Difficile ».

- **Identification** : le `PlayerPanel` d'une IA porte un badge « IA · Normal » ; le `TurnHeader` affiche
  « À vous, Rouge » pour un humain, « Bleu (IA) réfléchit… » pendant le tour d'une IA.
- **Pas d'interaction pendant un tour d'IA** : aucune cible sélectionnable, `ActionBar` en lecture seule ;
  l'humain peut consulter les panneaux et le journal.
- **Lisibilité des coups d'IA** : chaque coup est montré (cibles brièvement surlignées en `is-preview`, puis
  animation), suivi d'une ligne de journal. Délai entre deux coups d'IA réglable (instantané / normal /
  lent) ; bouton « Pause » pour regarder la situation.
- **Annuler** : revient à la dernière décision **humaine** et annule les coups d'IA qui l'ont suivie (même
  barrière d'information cachée que § 9).
- **Fluidité** : les IA calculent dans un Web Worker ; l'interface ne gèle jamais, même au niveau
  « Difficile » (budget de temps par coup, `docs/architecture.md` § 13).
