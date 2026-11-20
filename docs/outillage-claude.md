# Outillage Claude Code

Tout est installé **dans le dépôt** (portée projet) : chaque session Claude Code, locale ou cloud, en
dispose sans rien installer, aux versions figées ci-dessous.

## 1. Inventaire

| Élément                           | Chemin                                      | Source                                               | Version                                                               |
| --------------------------------- | ------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------- |
| Skill `svelte-core-bestpractices` | `.claude/skills/svelte-core-bestpractices/` | `sveltejs/ai-tools`, `tools/skills/`                 | tag `svelte-core-bestpractices-v2026.10.26-045238` (commit `7b72fc5`) |
| Skill `svelte-code-writer`        | `.claude/skills/svelte-code-writer/`        | `sveltejs/ai-tools`, `tools/skills/`                 | tag `svelte-code-writer-v2026.10.26-045239` (commit `7b72fc5`)        |
| Sous-agent `svelte-file-editor`   | `.claude/agents/svelte-file-editor.md`      | `sveltejs/ai-tools`, `tools/agents/`                 | commit `7b72fc5`                                                      |
| Serveur MCP `svelte`              | `.mcp.json`                                 | npm `@sveltejs/mcp`                                  | `0.1.30` (figée)                                                      |
| Skill `grill-me`                  | `.claude/skills/grill-me/`                  | `mattpocock/skills`, `skills/productivity/grill-me/` | commit `abeeaf9`                                                      |
| Skill `grilling` (dépendance)     | `.claude/skills/grilling/`                  | `mattpocock/skills`, `skills/productivity/grilling/` | commit `abeeaf9`                                                      |
| Skill `etape`                     | `.claude/skills/etape/`                     | ce dépôt                                             | —                                                                     |
| Règles par dossier                | `.claude/rules/{svelte,moteur,tests}.md`    | ce dépôt                                             | —                                                                     |
| Activation du MCP                 | `.claude/settings.json`                     | ce dépôt                                             | `enabledMcpjsonServers: ["svelte"]`                                   |

- Les fichiers vendorisés sont copiés **sans modification** ; la licence MIT d'origine est jointe dans
  chaque dossier (`LICENSE`).
- Le sous-agent `svelte-file-editor` est la version de `tools/agents/` : contrairement à la copie du plugin,
  elle ne force pas `permissionMode: acceptEdits` ; le sous-agent garde donc le mode de permission de la
  session.
- `.claude/` est exclu de Prettier (étape 0) pour ne jamais reformater ces fichiers.

## 2. Comment ça s'utilise

### Skills Svelte (automatiques)

- `svelte-core-bestpractices` : bonnes pratiques Svelte 5 (runes, `$derived` plutôt qu'`$effect`,
  snippets, `{#each}` à clé, `createContext`, attachments…). Chargé par Claude dès qu'il touche du Svelte.
- `svelte-code-writer` : mode d'emploi de la CLI `@sveltejs/mcp` (doc et autofixer).
- `svelte-file-editor` : sous-agent spécialisé qui écrit un fichier Svelte puis le valide à l'autofixer.
- `CLAUDE.md` et `.claude/rules/svelte.md` **imposent** leur usage à chaque fichier `.svelte` /
  `.svelte.ts`.

### Serveur MCP `svelte`

Outils : `list-sections` (sommaire de la doc Svelte 5 / SvelteKit), `get-documentation` (sections
choisies), `svelte-autofixer` (analyse d'un composant), `playground-link` (lien vers le playground —
jamais pour du code déjà écrit dans le projet).

- Approbation : `.claude/settings.json` approuve le serveur `svelte`. Ce réglage n'est pris en compte que
  dans un dossier marqué « de confiance » ; sinon Claude Code demande l'accord au premier lancement.
  Vérifier l'état avec `/mcp`.
- La CLI équivalente est disponible via `npx @sveltejs/mcp <commande>` ; après l'étape 0, `npx` utilise la
  version figée installée en devDependency.

### `/grill-me` (uniquement sur demande)

- `/grill-me <sujet>` lance un interrogatoire structuré : questions par « rounds », chacune avec une
  réponse recommandée, jusqu'à une compréhension partagée. Utile pour concevoir ou clarifier une règle.
- `grill-me` porte `disable-model-invocation: true` : Claude ne peut pas le lancer de lui-même.
- `grilling` (le moteur de l'interrogatoire) reste invocable par le modèle comme dans l'original, sinon
  `/grill-me` ne pourrait pas le charger. `CLAUDE.md` interdit de l'utiliser sans demande explicite.
- Préférence possible (dans votre `~/.claude/CLAUDE.md` personnel) : `When grilling, ask one question at a
time.` pour une question à la fois.

### `/etape`

Pilote le plan pas à pas : voir le mode d'emploi en tête de `PLAN.md`.

## 3. Réseau : sessions locales et cloud

- Le serveur MCP 0.1.30 interroge `https://svelte.dev` **dès son démarrage**, et `list-sections` /
  `get-documentation` en dépendent.
- **En local** : rien à faire.
- **En session cloud Claude Code** au réseau restreint :
  - utiliser l'environnement cloud **« Projet-rune »** (personnel, créé le 2026-11-20) : il autorise l'hôte
    `svelte.dev` en plus des registres de paquets. Vérifié dans cet environnement : le serveur MCP démarre,
    `list-sections` et `svelte-autofixer` répondent ;
  - Node n'utilise le proxy de la session que si `NODE_USE_ENV_PROXY=1` : c'est déjà dans `.mcp.json` pour le
    serveur ; pour la CLI, préfixer : `NODE_USE_ENV_PROXY=1 npx @sveltejs/mcp list-sections`.
- **Sans accès à `svelte.dev`** (constaté le 2026-11-20 dans l'environnement cloud par défaut) :
  - le serveur MCP plante au démarrage (`/mcp` l'affiche en échec) ;
  - `npx @sveltejs/mcp svelte-autofixer ./Fichier.svelte` (mode chemin) plante aussi ;
  - l'autofixer fonctionne en passant le **contenu** :
    `npx @sveltejs/mcp svelte-autofixer "$(cat src/lib/ui/components/Board.svelte)" --svelte-version 5.59.1`
    — lire l'objet `{ issues, suggestions }` affiché et ignorer le code de sortie (non nul à cause de
    l'échec réseau en arrière-plan).

## 4. Mettre à jour

Toujours relire les nouveaux fichiers avant de les committer : ils deviennent des instructions pour Claude.

Skills et sous-agent Svelte :

```bash
tmp=$(mktemp -d)
git clone --filter=blob:none https://github.com/sveltejs/ai-tools "$tmp/ai-tools"
git -C "$tmp/ai-tools" tag -l 'svelte-core-bestpractices-v*' | tail -3   # choisir le tag
git -C "$tmp/ai-tools" archive <tag> tools/skills/svelte-core-bestpractices | tar -x -C "$tmp"
# relire "$tmp/tools/skills/svelte-core-bestpractices", puis remplacer le dossier .claude/skills/… (garder LICENSE)
```

Même procédure pour `svelte-code-writer` (tag `svelte-code-writer-v…`) et pour
`tools/agents/svelte-file-editor.md`.

Serveur MCP : changer la version dans `.mcp.json` **et** la devDependency `@sveltejs/mcp` (mêmes numéros).

`grill-me` / `grilling` : même principe depuis `https://github.com/mattpocock/skills`
(`skills/productivity/grill-me/` et `skills/productivity/grilling/`) ; garder
`disable-model-invocation: true` sur `grill-me`.

Alternative : les plugins officiels se mettent à jour seuls, mais ne sont pas figés et, pour Matt Pocock,
installent tous ses skills. La copie dans le dépôt a été préférée pour garder les versions demandées et un
comportement identique en local et en cloud.
