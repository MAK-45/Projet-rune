# Documentation de RUNE

## Ordre de lecture

1. `../CLAUDE.md` — conventions et workflow (chargé automatiquement par Claude Code).
2. `../PLAN.md` — les étapes, leur statut, les questions ouvertes. **Point d'entrée de chaque session.**
3. `architecture.md` — comment le moteur rend le jeu automatique (décisions, flux, rejouabilité, Svelte).
4. `interface.md` — principes UI/UX : surbrillance, sélection par cibles, informations visibles.
5. `tests.md` — tests en code (Vitest, Node), format des cas de test, invariants, simulations.
6. `regles/` — la spécification des règles du jeu (format dans `regles/README.md`).
7. `outillage-claude.md` — skills, sous-agent et MCP installés, versions, mise à jour.

Documents créés plus tard par les étapes : `style-graphique.md` (étape 1), `rapports/` (simulations).

## Qui lit quoi

| Document                                      | Lu par Claude                                        | Modifié par                                          |
| --------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------- |
| `CLAUDE.md`, `.claude/rules/`                 | automatiquement (les règles selon le dossier touché) | rarement, sur décision de l'utilisateur              |
| `PLAN.md`                                     | à chaque `/etape`                                    | Claude (statuts, DoD, bilans) ; l'utilisateur valide |
| `architecture.md`, `interface.md`, `tests.md` | quand l'étape les cite                               | tenus à jour quand une signature change              |
| `regles/`                                     | l'étape concernée, uniquement les fichiers utiles    | rédigés à l'étape 4, tranchés par l'auteur du jeu    |
