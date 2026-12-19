# CULTE · Consignes pour Codex

Projet francophone. Lire [PLAN.md](PLAN.md) et le document du jalon avant toute modification. Le socle SvelteKit est installé. Le moteur de jeu reste à développer.

## Avancer avec l'auteur

- Travailler sur la branche demandée, actuellement `new`. Préserver les modifications existantes. Ne traiter que la première étape non validée. Le jalon 1 prévoit neuf thèmes au choix par joueur. Conserver les préférences et les identifiants existants.
- Pour chaque étape, fournir les fichiers modifiés, vérifications réellement exécutées, résultats et points à valider. **Passer de ☐ à ☑ uniquement après tests verts et validation explicite de l'auteur.** Ne jamais commencer l'étape suivante avant ces deux conditions. Au jalon graphique, les contrôles documentaires remplacent les scripts encore absents.
- [Règles](docs/rules.md) et [modèle](docs/game-model.md) forment la référence. Préserver la distinction entre matériel connu, hypothèses prototype-1 et arbitrages A/B. Consigner tout changement validé dans les documents, le catalogue versionné et les [cas de test](docs/test-cases.md). Ne jamais modifier les règles pour faire passer une simulation.
- Livrer de petits changements vérifiables. Utiliser le français pour l'UI, les explications et les scénarios, l'anglais pour les identifiants TypeScript. Ne pas publier de journal contenant des mains secrètes.

## Skills obligatoires

Pour toute création, modification, revue ou analyse de code Svelte, charger **les deux** fichiers [svelte-core-bestpractices](.agents/skills/svelte-core-bestpractices/SKILL.md) et [svelte-code-writer](.agents/skills/svelte-code-writer/SKILL.md), y compris pour `.svelte.ts` et `.svelte.js`. Suivre leurs références au besoin. Utiliser `svelte-autofixer` pour chaque composant avant livraison, traiter les diagnostics et revérifier. En cas d'échec d'un outil, le signaler explicitement.

Sources installées dans `.agents/skills/` — [best practices](https://github.com/sveltejs/ai-tools/releases/tag/svelte-core-bestpractices-v2026.10.26-045238) et [code writer](https://github.com/sveltejs/ai-tools/releases/tag/svelte-code-writer-v2026.10.26-045239), versions des tags, références et licences incluses. [MCP 0.1.30](https://github.com/sveltejs/ai-tools/releases/tag/%40sveltejs%2Fmcp%400.1.30) configuré dans `.codex/config.toml` pour les espaces de travail approuvés. Le CLI exige un accès à svelte.dev. Sur cette machine avec Node 24, le préfixe `NODE_USE_ENV_PROXY=1` utilise le proxy configuré.

```sh
NODE_USE_ENV_PROXY=1 npx --yes @sveltejs/mcp@0.1.30 list-sections
NODE_USE_ENV_PROXY=1 npx --yes @sveltejs/mcp@0.1.30 get-documentation 'svelte/$state,svelte/$derived'
NODE_USE_ENV_PROXY=1 npx --yes @sveltejs/mcp@0.1.30 svelte-autofixer ./src/routes/+page.svelte
```

[grill-me et sa dépendance grilling](https://github.com/mattpocock/skills) sont installés avec déclenchement implicite désactivé. **Ne lancer ni grill-me ni grilling sans demande explicite de l'auteur.** La simple mention de leur installation ou d'une ambiguïté de règle ne les active pas.

## Architecture et qualité

- Svelte 5 avec runes modernes, SvelteKit, TypeScript strict. Composants minces, état par partie, aucun singleton mutable côté serveur. Cf. [interface](docs/ui-spec.md).
- Respecter le [contrat des thèmes](docs/themes.md). Un contrôleur de jeu partagé, des dispositions réutilisables et des thèmes découverts automatiquement. Aucun branchement par nom de thème dans le moteur, les décisions, l'IA ou Colyseus. Vérifier la parité des options et la confidentialité pour chaque thème.
- Moteur TypeScript pur dans `src/lib/engine/`. État immuable côté appelant, `getLegalActions` et `applyAction` uniques, seed et révisions explicites. Ni API navigateur, ni horloge, ni `Math.random`, ni I/O, ni dépendance Svelte dans le moteur.
- Les [IA](docs/ai.md), humains, simulations et [Colyseus](docs/multiplayer.md) consomment les mêmes décisions légales. Aucune règle copiée dans une vue, un bot ou le réseau. Séparer informations publiques et privées dès la première projection.
- Vitest en Node uniquement. Pour chaque règle, inclure état → action → état attendu, frontières et interdits. Une correction de bug commence par un test de régression ou une seed reproductible. Aucun test navigateur. Multi en ligne exclusivement au dernier jalon.

## Commandes

Utiliser Node 24 et npm. Sur un clone neuf, lancer `npm ci` pour installer les versions de `package-lock.json` et synchroniser SvelteKit. Vérifier aussi les liens, les tableaux et `git diff --check`.

| Commande | Fonction |
|---|---|
| `npm ci` | Installer les dépendances verrouillées |
| `npm run dev` | Serveur de développement SvelteKit |
| `npm run check` | Synchronisation SvelteKit, svelte-check et types stricts des scripts et tests |
| `npm run lint` | ESLint et Prettier en vérification, hors dépendances et skills tiers |
| `npm test` | Vitest run, suite complète sans veille |
| `npm test -- tests/engine` | Sous-suite ciblée lorsque présente |
| `npm run build` | Build de production |
| `npm run preview` | Servir localement le build de production |

Commandes prévues pour les prochains jalons

| Commande | Fonction |
|---|---|
| `npm run simulate -- --games 100 --seed 1 --players 2,3,4,5 --level standard` | Campagne sans UI dès le jalon 4 |
| `npm run replay -- fichier.json` | Rejouer une trace dès le jalon 4 |
| `npm run server` | Colyseus, uniquement au jalon 7 |
