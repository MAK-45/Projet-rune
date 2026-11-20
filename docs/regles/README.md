# Spécification des règles — format et conventions

**Statut : vide.** Ce dossier attend les règles d'une **version originale** du jeu (le premier document de
règles fourni reprenait un jeu de société publié existant et n'est pas repris ici). Tant qu'il est vide,
l'étape 4 de `PLAN.md` reste ⛔ et aucune règle de jeu n'est implémentée.

La spécification doit permettre d'implémenter **sans rien deviner** : chaque règle est numérotée, chiffrée,
testable, et chaque ambiguïté a été tranchée par l'auteur du jeu.

## 1. Organisation des fichiers

Un fichier par domaine, pour qu'une étape d'implémentation ne lise que ce dont elle a besoin :

```
docs/regles/
  README.md            ce fichier (format et conventions)
  00-glossaire.md      termes du jeu ↔ identifiants de code (anglais)
  01-materiel.md       composants, quantités, tables de contenu (valeurs exactes)
  02-mise-en-place.md  état de départ, premier joueur
  03-tour.md           structure du tour, phases, ordre des joueurs
  04-….md              un fichier par domaine : plateau et zones, actions, résolution, cartes, personnages…
  09-victoire.md       conditions de victoire, départage, fin de partie
  10-priorites.md      ordre de résolution des effets, égalités, cas limites, réserves épuisées
  decisions.md         journal des points tranchés (D-01, D-02…)
```

## 2. Conventions

- **ID de règle** : `R-<DOMAINE>-<nn>` ; domaine en majuscules, 3 à 6 lettres (`SETUP`, `TOUR`, `PLACE`,
  `RESOL`, `CARTE`, `PERSO`, `VICT`, `PRIO`…). Un ID n'est **jamais renuméroté** : on insère `R-PLACE-02a`.
- **ID de cas de test** : `T-<DOMAINE>-<nn><lettre>` (`T-PLACE-02a`, `T-PLACE-02b`), rattaché à une règle.
- **Balises** :
  - sans balise : règle écrite par l'auteur ;
  - `[DÉCISION D-nn]` : point tranché par l'auteur, détaillé dans `decisions.md` ;
  - `[OUVERT]` : point non tranché — **bloque** l'implémentation de cette règle ;
  - `[EXEMPLE]` : illustration, non normative.
- **Valeurs exactes** : aucune fourchette (« de 2 à 7 »), aucune valeur « masquée » ou « tirée au hasard » :
  chaque exemplaire de chaque carte a ses nombres.
- **Vocabulaire** : un terme du glossaire a un seul sens dans tout le dossier.

## 3. Gabarit d'une règle

```markdown
### R-PLACE-02 — Accès aux zones

- **Quand** : phase de placement, au moment où un joueur pose un jeton.
- **Qui choisit** : le joueur actif.
- **Règle** : une zone n'est accessible que si le joueur possède au moins `seuil(zone)` ressources X
  (table « Zones » de `01-materiel.md`).
- **Coût / plafond** : aucun.
- **Si c'est impossible** : la zone n'est pas proposée ; elle figure dans `blocked` avec la raison
  « Il faut au moins N X ».
- **Exceptions** : R-CARTE-07.
- **Décisions** : [DÉCISION D-03] le seuil est vérifié après paiement du coût de pose.

#### T-PLACE-02a — Zone inaccessible sans le prérequis

- Étant donné : 2 joueurs ; p1 a 1 X ; z7 exige 3 X
- Quand : p1 doit poser un jeton
- Alors : aucune option `place:*:z7` ; `blocked` contient z7 avec « Il faut au moins 3 X »

#### T-PLACE-02b — Seuil exact

- Étant donné : p1 a exactement 3 X ; z7 exige 3 X
- Quand : p1 joue `place:t1:z7`
- Alors : t1 est sur z7 ; événement `tokenPlaced`
```

Questions à se poser pour chaque règle : qui peut agir, quand, combien de fois ? Obligatoire ou
facultatif ? Que se passe-t-il si c'est impossible (réserve vide, plafond, cible absente) ? Qui choisit (le
joueur actif, la victime, le hasard) ? Dans quel ordre si plusieurs joueurs ou effets sont concernés ?
Comment départager une égalité ? L'information est-elle publique ou cachée ?

## 4. Gabarit d'une table de contenu

```markdown
| id  | nom     | exemplaires | coût | effet (id)   | paramètres              | condition | texte affiché   |
| --- | ------- | ----------- | ---- | ------------ | ----------------------- | --------- | --------------- |
| c01 | Exemple | 2           | 3    | gainResource | `{ resource: x, n: 2 }` | —         | « Gagnez 2 X. » |
```

Ces tables sont recopiées telles quelles dans `src/lib/engine/content/` ; elles sont la seule source des
nombres du jeu.

## 5. Prête à implémenter ? (DoD de l'étape 4)

- [ ] Toutes les règles ont un ID ; le glossaire est complet
- [ ] Toutes les tables de contenu sont complètes, valeurs exactes
- [ ] 0 balise `[OUVERT]` ; chaque `[DÉCISION]` est validée par l'auteur
- [ ] Chaque règle a au moins un cas nominal, un cas limite et un cas d'interdiction
- [ ] Priorités, égalités, réserves épuisées et plafonds écrits dans `10-priorites.md`
- [ ] Invariants propres au jeu listés (conservation du matériel, bornes…) pour `docs/tests.md` § 8
- [ ] Pour chaque règle qui calcule (vainqueur, coût, score…), la formule est écrite assez précisément pour
      qu'un oracle indépendant puisse la recoder (`docs/tests.md` § 2)
