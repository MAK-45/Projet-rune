---
paths:
  - "src/**/*.spec.ts"
  - "src/**/*.test.ts"
  - "tests/**"
  - "scripts/**"
---

# Règles des tests

- Vitest en environnement **Node**. Aucun test dans un navigateur (ni Playwright, ni mode browser de
  Vitest) : la suite complète doit rester rapide (objectif < 30 s).
- Nommage : `describe('R-XXX-nn <titre de la règle>')`, `it('T-XXX-nn: <comportement attendu>')`. Les IDs
  viennent de `docs/regles/` (ou de `PLAN.md` pour T-CORE, T-DEMO, T-UI).
- Construis les états avec le builder `scenario()` (`src/lib/engine/testing/`), jamais un `GameState`
  complet écrit à la main.
- Graine toujours fixée ; aucun test ne dépend de l'ordre d'exécution ni d'un autre test.
- Vérifie les **options proposées** (présence ET absence), puis l'état et les événements émis.
- Un bug corrigé = un test de régression qui échouait avant le correctif.
- Interdits : `.skip`, `.only` ou `.todo` commités, assertion affaiblie pour passer, snapshot régénéré sans
  avoir compris et expliqué la différence.
- Tests de composants (facultatifs) : `*.svelte.spec.ts` sous jsdom uniquement.
