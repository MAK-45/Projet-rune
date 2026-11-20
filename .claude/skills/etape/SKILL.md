---
name: etape
description: Démarre, reprend, affiche ou valide l'étape courante de PLAN.md en respectant le verrou entre étapes (une étape à la fois, validation explicite de l'utilisateur avant la suivante).
disable-model-invocation: true
argument-hint: "[statut | valider | <numéro d'étape>]"
---

# /etape — avancer d'une étape, jamais plus

Argument reçu : `$ARGUMENTS`

## 0. Lire l'état

Lis `PLAN.md` : le tableau de suivi, la section « Questions ouvertes », puis **uniquement** la section de
l'étape concernée. Lance `git status` et `git log --oneline -5`.

## 1. Agir selon l'argument

### `statut`

Affiche le tableau de suivi, l'étape courante, ses cases de DoD non cochées et les questions ouvertes qui la
concernent. Ne modifie rien. Fin.

### `valider`

1. Cherche l'étape au statut 🔵 « À valider ». S'il n'y en a pas, dis-le et arrête-toi.
2. Passe-la en ✅, remplis « Validée le » (`date +%F`) et « Commit » (hash court du commit de fin d'étape).
3. Commit `plan: étape N validée`.
4. Annonce l'étape suivante (titre et objectif en deux lignes) et recommande `/clear` puis `/etape`.
   **Ne la démarre pas.** Fin.

### `<numéro>`

Affiche la section de cette étape. Si elle est 🟡, propose de la reprendre. Si une étape antérieure n'est
pas ✅, refuse de la démarrer et explique pourquoi. Fin.

### (aucun argument) — faire avancer le projet

1. Une étape est 🔵 → **ne code rien**. Rappelle son bilan et comment la vérifier ; demande
   `/etape valider` ou les corrections voulues. Si l'utilisateur demande des corrections, repasse l'étape
   en 🟡, corrige, puis refais la clôture (§3). Fin.
2. Une étape est 🟡 → reprends-la : relis les cases déjà cochées, le bilan partiel, `git log`, `git diff`.
3. Sinon, prends la première étape ⬜ dont **toutes** les précédentes sont ✅, et vérifie sa section
   « Prérequis ». Prérequis manquant → statut ⛔ avec la raison dans le tableau, explique ce qu'il faut, fin.
4. Passe l'étape en 🟡 dans le tableau, puis exécute-la (§2).

## 2. Exécuter l'étape

- Annonce en 3 à 6 puces ce que tu vas produire. Si l'étape te paraît trop grosse pour une session,
  propose un découpage (N.a, N.b…) **avant** de coder et attends l'accord de l'utilisateur.
- Lis les documents cités par l'étape, pas les autres.
- Moteur : écris d'abord les tests des cas `T-…` de l'étape (ils échouent), puis le code jusqu'au vert.
- Svelte : skills `svelte-core-bestpractices` et `svelte-code-writer` (ou sous-agent `svelte-file-editor`),
  puis `svelte-autofixer` jusqu'à zéro problème.
- N'invente aucune règle. Un point absent ou ambigu de `docs/regles/` → ajoute-le aux « Questions
  ouvertes » de `PLAN.md` et pose la question.
- Ne touche pas au périmètre des étapes suivantes.

## 3. Clôturer l'étape

1. Lance `npm run format && npm run lint && npm run check && npm run test`, plus `npm run build` si l'UI a
   changé et `npm run verify` si le moteur a changé (dès que le vérificateur existe, étape 2). Tout doit
   passer ; sinon corrige, ne contourne pas. Une violation trouvée par `verify` devient un test de
   régression avant d'être corrigée.
2. Coche chaque case de la DoD en ajoutant sa preuve courte (commande → résultat).
3. Remplis le « Bilan » : ce qui est fait, écarts par rapport au plan, comment vérifier (commandes, route à
   ouvrir), questions ouvertes.
4. Passe l'étape en 🔵 « À valider » dans le tableau.
5. Commit `etape-N: <résumé>`. Push seulement si l'utilisateur l'a demandé ou si la session est une
   session cloud éphémère.
6. Termine par : récapitulatif, instructions de vérification, puis « `/etape valider` pour valider, ou
   dites-moi quoi corriger ». **STOP : ne commence pas l'étape suivante.**
