# Jalon 7 · Colyseus

## Version de la branche new_3

Voir le [mode d’emploi](../README.md) et le [serveur](../server/RuneRoom.ts). Les sections de conception ci-dessous décrivent la cible initiale. La version actuelle utilise les choix suivants.

- Deux mots de passe vérifiés côté serveur déterminent les droits. Seul l’administrateur peut ouvrir, lancer, suspendre ou réinitialiser une partie. Son départ ferme le salon, sans donner de privilèges à un joueur. Le code est facultatif pour simplifier la connexion. Il permet de cibler une table, sans constituer un secret.
- Le serveur utilise une enveloppe JSON individuelle `snapshot` par connexion Colyseus. La projection publique et la vue privée sont produites ensemble par `viewFor`. Le journal public est envoyé par incréments avec `logOffset`. Une demande `sync` ou une reconnexion renvoie un instantané complet. Aucune main adverse, configuration secrète ou préférence de thème dans ces messages.
- `control` gère les sièges et le cycle de la partie. La requête `act` inclut l’identifiant de la partie pour distinguer les revanches. Le serveur vérifie l’acteur associé à la session, la révision et la décision exacte. Chaque transition est enregistrée avant diffusion. L’archive contient l’état et les décisions privées nécessaires au rejeu. Les fichiers inactifs de plus de 24 h sont purgés au démarrage puis toutes les heures.
- La reconnexion de 120 s vaut pendant la vie du processus. Les jetons de session ne sont pas restaurés après un redémarrage. Le rejeu d’une archive vérifie l’état, sans rouvrir le salon.

## Conception initiale


À entreprendre après validation du jeu local avec humains et IA. Conserver les mêmes [actions](game-model.md), règles, projections et composants. Installer et verrouiller des versions compatibles du serveur Colyseus et de son SDK client à ce jalon. Un processus Node distinct héberge les salles. SvelteKit ne contient aucune autorité de jeu.

## Salle privée et cycle de vie

1. Un hôte crée une salle privée par code. Dans le salon, 2–5 sièges, au moins un humain. L'hôte configure ordre et IA, chacun confirme sa rune ou le tirage et sa couleur. Toute modification de la configuration partagée annule les confirmations. Vérifier protocoles et catalogue à l'entrée, refuser doublons, siège occupé, partie commencée ou salle pleine. Pas de spectateur dans la première version.
2. Démarrer quand l'hôte le demande et que tous les humains sont prêts. Figer les sièges et versions. Le serveur choisit et conserve la seed privée, appelle `createGame` une seule fois et publie le premier état. L'hôte n'obtient aucun accès supplémentaire aux mains.
3. Une file séquentielle par salle traite commandes, réponses, IA et reconnexions. Une commande validée donne une unique transition. Conserver un instantané JSON et le journal ordonné côté serveur avant diffusion. Si l'écriture échoue suspendre la salle sans annoncer de succès. Une IA utilise uniquement la vue de son siège. Aucun client n'applique un gain ou un tirage de sa propre initiative.
4. En fin de partie diffuser le résultat et les voies, figer les commandes. Une revanche ouvre un nouveau salon. Les journaux complets restent privés. Conservation proposée de 24 h après clôture pour diagnostic, avec purge programmée côté serveur.

## Apparence individuelle

Chaque participant choisit son [thème](themes.md) sur son appareil. Deux clients d'une même salle peuvent utiliser des dispositions différentes. En observant le tour de B, A conserve sa propre présentation. Aucun identifiant de thème dans le protocole, le schéma, les instantanés ou la négociation des versions. La salle reste jouable si un client ne dispose pas d'un thème présent chez un autre. À la reconnexion, appliquer les préférences locales à la dernière projection autorisée. Un changement de thème ne réinitialise ni le statut prêt ni une commande en vol.

## Synchronisation

| Canal | Message et données |
|---|---|
| État Colyseus partagé | `roomId, protocol, phase, revision, seats, publicView, connected, paused, outcome`. Schéma public construit par liste positive. Jamais de GameState complet, seed, piles ordonnées, mains ou références vers les cartes cachées. |
| Serveur → siège | `privateView { revision, hand, prompt, legalActions, privateEvents }`. Les choix en cours, dons et cartes de L11 ne sont envoyés qu'aux personnes autorisées. Le nombre de cartes peut rester public. |
| Siège → serveur | `act { requestId, revision, decision }`. L'identité du siège vient de la session de salle. Pas de siège arbitraire dans le message. |
| Serveur → siège | `ack { requestId, revision }` ou `reject { requestId, code, currentRevision }`. Codes fermés `STALE, TURN, INVALID, PAUSED, ENDED, VERSION`. Aucune information secrète dans les erreurs. |
| Resynchronisation | `sync { lastRevision }` rend une projection publique et une vue privée complètes à la révision courante. Une seule décision en vol par client. |

L'interface n'autorise une action que si les deux projections ont la même révision et que le siège est décideur. Un paquet privé en avance attend, un ancien est ignoré. Une révision manquante ou une interruption demande une synchronisation complète. Pas d'animation de succès avant acceptation. Les sélections privées sont masquées pour les autres, y compris dans le journal et les libellés de phase.

Dédupliquer par (partie, siège, requestId) avant contrôle de révision. Même requête déjà acceptée → même accusé sans nouvelle mutation. Même identifiant pour un contenu différent → rejet. Ensuite vérifier salle active, version, révision, acteur et appartenance exacte aux actions légales. Sérialiser deux demandes concurrentes et refuser la seconde devenue obsolète. Le journal de décision accepté est la référence de reprise.

## Déconnexion et reprise proposées

- En salon, libérer un départ volontaire et transférer l'hôte au premier humain restant. En jeu, conserver le siège et suspendre immédiatement toute progression, IA incluse. Afficher les absents et le statut. Aucune passe ou conversion en IA tacite.
- Utiliser la reconnexion Colyseus au même siège avec délai proposé de 120 s par déconnexion. Renvoyer les projections, y compris une réponse privée en attente. Reprendre quand tous sont revenus. Après expiration, clôturer comme partie interrompue sans vainqueur, distincte d'une fin R06. Les délais réseau ne font pas partie du moteur.
- En cas de redémarrage, recharger config, révision, état, file des décisions acceptées, déduplication et générateurs IA. Comparer au replay avant de réouvrir. Si la reprise exacte du siège ou des versions est impossible, conserver la trace et annoncer l'interruption.
- Valider sous Vitest dans Node avec clients de test et horloge simulée, sans navigateur. Couvrir les scénarios NET du [cahier de tests](test-cases.md).
