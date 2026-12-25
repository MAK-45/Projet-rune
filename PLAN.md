# CULTE · Plan d'implémentation

**Jalons 1 à 6 terminés.** Moteur et simulation sur `new_1`. Les 100 parties standard ont abouti. Deux dépassements en diagnostic aléatoire sont consignés dans le [bilan](docs/ai.md). L’auteur a validé les thèmes A et B du jalon 5. La [version HTML autonome](docs/CULTE.html) de `new_3` utilise La Cité Éternelle par défaut.

**À valider depuis `cd77cc4`.** Chaque carte jouée est illustrée et expliquée dans tous les thèmes, y compris les cartes jouées par un pouvoir. Rapport de force présente les joueurs en fiches carrées en haut du tableau. Voir les [contrôles TH14h et TH15g](docs/test-cases.md).

**À valider depuis `ac9890e`.** [Rapport de force](docs/themes.md) ajoute un tableau clair ou sombre. Depuis le retour sur `085b0a4`, le classement reflète les présences actuelles et les commandes de pose se déplient dans le lieu choisi. Voir [le scénario TH15g](docs/test-cases.md).

**Mise à jour validée par l’auteur sur `new_3`.** Le jeu prend le nom de CULTE. La validation couvre les noms et portraits des huit divinités, le Registre en liste continue, le choix du Prêtre depuis le lieu, la confirmation des poses payantes, le symbole des Autels et la résolution pas à pas avec bilan par lieu. Les 613 tests ont réussi.

**À valider sur `new_3` depuis `d8c542b`.** [La Cité Éternelle](docs/themes.md) ajoute une galerie illustrée. Les réserves affichent les jetons illustrés du culte après chaque coup et au bilan. Le [suivi des résolutions](docs/ui-spec.md) réunit les actions et gains publics par lieu. Les phases et les décisions restent distinctes.

**À valider depuis `35c9a3e`.** Ordre de pose commun à tous les thèmes, rappel des décisions antérieures de la ronde, explication des pouvoirs et fiches des joueurs avec les variations de chaque lieu.

**Résolution mobile sur `new_3` depuis `5103144`.** La tuile B retenue par l’auteur réunit les actions et les présences sur le plateau. Chaque groupe de jetons porte son pseudo, y compris sur les lieux voisins. Voir [l’interface](docs/ui-spec.md) et les contrôles TH14a et TH14b.

**Placement mobile sur `new_3` depuis `ec7e141`.** La variante B retenue par l’auteur présente la dernière pose dans la tuile. Un halo continu identifie le nouveau jeton jusqu’à OK. Voir [le plateau de placement](docs/ui-spec.md#plateau-de-placement) et les contrôles TH15a et TH15b.

**Choix du Prêtre sur `new_3` depuis `2f74b76`.** La variante A retenue par l’auteur présente les jetons dans la tuile agrandie. Une petite fenêtre demande confirmation si la pose coûte un Fidèle. Voir [le plateau de placement](docs/ui-spec.md#plateau-de-placement) et les contrôles TH15c et TH15d.

**Résolution mobile sur `new_3` depuis `1f60e0f`.** La variante B retenue présente le coût et le bénéfice côte à côte dans la tuile. Voir [la résolution par lieu](docs/ui-spec.md#résolution-par-lieu) et le contrôle TH14c.

**Choix de l’auteur depuis `5213a96`.** La présentation A est retenue pour le commerce, le bilan adverse et les pouvoirs. Le bilan des lieux reprend les jetons groupés de B1. Voir [l’interface](docs/ui-spec.md).

## Mode d'emploi

☐ à faire ou en attente de validation · ☑ terminé. Chaque ligne est une étape distincte, y compris au sein d'un jalon. Respecter l'ordre du tableau. Pour cocher, consigner sous la ligne la date, le résultat des contrôles et la validation explicite de l'auteur. **Aucune étape suivante avant les tests verts et cette validation.** Un retour impose de corriger et de revérifier la même étape.

Les IDs de tests viennent du [cahier Vitest](docs/test-cases.md). À partir de 2.1, chaque ligne exige aussi `npm run check`, `npm run lint`, `npm test` et `npm run build` verts, avec toutes les suites déjà livrées. Ajouter les cas au fur et à mesure que leurs dépendances existent. Toute variante reportée est explicitement rattachée à une étape ultérieure. Les tests de simulation ne remplacent pas les tests unitaires.

Abréviations de chemins dans les tableaux — E = `src/lib/engine/`, T = `tests/engine/`, U = `src/lib/ui/`, B = `src/lib/ai/`. Chaque module E mentionné a sa suite T de même nom en `.test.ts`.

## 1 · Direction graphique

| Étape et objectif | Fichiers et tâches | Acceptation et contrôles |
|---|---|---|
| ☑ 1.1 Définir les présentations mobiles | [docs/ui-spec.md](docs/ui-spec.md), ce plan. Comparer **A** tablettes d'obsidienne, **B** registre de la cité, **C** procession astrale, **D** archipel d'écume, **E** arcade du couchant, **F** estampes du levant, **G** rosace des marées, **H** pop des titans et **I** ligne de brume. Consigner le choix et les ajustements demandés. | Neuf palettes, typographies, ambiances et maquettes comparables. Contrôle documentaire des 13 Lieux, lisibilité, main et accès aux rivaux. Choix explicite obligatoire. Aucun code. |

[Comparer les neuf maquettes](docs/maquettes/comparatif-neuf.png) · [Voir les ajouts G à I](docs/maquettes/comparatif-GHI.png) · [Feuilleter sur mobile](docs/maquettes/RUNE-maquettes.pdf)

**Validation du 13 décembre 2026.** L'auteur valide les neuf thèmes A à I et le choix individuel par joueur. Le [contrat des thèmes](docs/themes.md) précise comment les intégrer au jalon 5. Contrôles documentaires réussis sur les neuf écrans, le PDF, les liens locaux et les contrastes des palettes de base. La vérification des composants et des interactions relève des tests TH01 à TH17 aux jalons 5 à 7.

## 2 · Socle technique

| Étape et objectif | Fichiers et tâches | Acceptation et tests |
|---|---|---|
| ☑ 2.1 Installer SvelteKit | `package.json`, verrou npm, configs SvelteKit, TS, Vite, Vitest, ESLint, Prettier, `src/routes/+page.svelte`, `tests/setup.test.ts`, [AGENTS.md](AGENTS.md). Installer Svelte 5, TS strict, Vitest Node et scripts. Conserver les documents. | Installation propre par `npm ci`, page minimale compilée, test de chargement en Node sans DOM. Vérifier dev, check, lint, test, build et autofixer. Aucun jeu. |

**Étape 2.1 validée explicitement par l’auteur le 13 décembre 2026 · `638745f`.** Installation propre avec `npm ci --offline` sous Node 24. Page servie en développement (HTTP 200), types, lint, test de rendu Node sans DOM et build réussis. Accès à la documentation rétabli et vérifié par `list-sections`. Le CLI `svelte-autofixer` ne signale aucun problème ni suggestion.

## 3 · Moteur TypeScript pur

[Référence des règles](docs/rules.md) · [Contrat du moteur](docs/game-model.md). Tester les effets en isolation sur des états construits avant de brancher leurs dépendances. Aucun module de simulation, d'UI de jeu ou de réseau à ce jalon.

**3.1 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`a68f8bb`).** L’auteur a accepté le catalogue provisoire `prototype-1` et les arbitrages A1–A18 et B1–B10. Les 14 tests du catalogue et le test de rendu passent, ainsi que `check`, `lint` et `build`. D03 suit R01 à quatre joueurs (Cthulhu, 21 en Lumière). La création effective des parties de D03 et la distribution de D04 avec trois cartes visibles sont testées en 3.2.

**3.2 · Étape validée par l’auteur le 13 décembre 2026 (`7370b52`).** D01–05 et D07 passent pour la création de partie. Les 63 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. D06 et le contrôle de D07 après une décision sont traités en 3.4.

**3.3 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`37df31b`).** T01–10 et INT03 passent sur les fonctions de gestion du matériel. Les 85 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. T02 suit R09, seul un Prêtre disponible peut payer un Rituel. Les tests des actions en partie restent aux étapes indiquées dans le tableau, dont T10 pour L12 en 3.10 et M6 en 3.13.

**3.4 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`92ab1c6`).** Les 104 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. D06 et D07 couvrent le protocole, le journal privé et la reprise sur des scénarios synthétiques. INT04 vérifie les sélections et l’absence de préfixes sans suite. Les cas sur les aptitudes réelles restent en 3.17–3.19 et le rejeu de parties complètes en 4.2.

**3.5 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`e9b523b`).** Les 124 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. A01–08, P1, P2 et P4 couvrent les poses, la Prière et les transactions. Les effets des Lieux sont isolés jusqu’aux étapes 3.7 à 3.10.

**3.6 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`2a08b0b`).** Les 142 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. C01–10, T06 et T09 couvrent la résolution sur des états préparés. C07 distingue la présence à zéro du seuil de Communauté en raison du bonus de P3. La libération des Rituels en fin de tour reste en 3.11.

**3.7 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`6f9a3f1`).** Les 170 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. L1, L3–6, A09–12 et T01 couvrent les bénéfices, la Suprématie et la Célébration. Les effets adverses d’A12 sont simulés en attendant les étapes 3.14 et 3.16.

**3.8 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`ac528db`).** Les 180 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. L2a–d, T07 et C04 couvrent les mises, les collisions et les priorités avec conservation des 100 Pièces. Le jeu des cartes correspondantes reste en 3.13 et 3.15.

**3.9 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`c0e132e`).** Les 201 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. L7–9 et T03–06 couvrent la construction, les hausses et les gains de Fidèles, y compris la construction par Prière sur un Lieu antérieur.

**3.10 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`ec4961a`).** Les 264 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. L10–13, P3 et T10 couvrent les derniers Lieux, les douze Communautés, la pioche privée et les seuils des deux faces des huit runes.

**3.11 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`18e0342`).** Les 284 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. V01–05, A13, C09 et l’exemple Fafnir contre Tiamat couvrent la clôture et la reprise. Les effets adverses de V02 et V05 restent à vérifier par jeu réel aux étapes 3.14 et 3.15.

**3.12 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`f44b1c5`).** Les 302 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. D04, P1–7 et SUP couvrent les sceaux, les piles, les coûts mixtes et les passifs. Les effets individuels des cartes restent à brancher aux étapes 3.13 à 3.15.

**3.13 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`bd1eaa2`).** Les 369 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. Les 28 exemplaires M1–7 ont été vérifiés sur les deux faces, avec T07, T10, L2d, A14 et le rejeu depuis la distribution.

**3.14 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`0060408`).** Les 439 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. Les scénarios I1–7, INT03 et A12 couvrent les Intrigues de ressources et la reprise pendant une réponse obligatoire.

**3.15 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`5f04891`).** Les 481 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. I8–11, L2d, C04–05, C10, V02 et V05 utilisent les cartes réelles. Le Calice de clarté reste simulé avant la 3.17.

**3.16 · Étape validée explicitement par l’auteur le 13 décembre 2026 (`20f1bc6`).** Les 503 tests passent, ainsi que `npm run check`, `npm run lint` et `npm run build`. O1–4, S1–4 et SUP couvrent les aptitudes d’Anubis et de Cthulhu. Si la pile de Miracles est vide, Momification exige une Foule à retirer en Lumière.

**3.17 · 13 décembre 2026** — Enchaînement validé au préalable par l’auteur. 512 tests, typage, lint et build réussis. Résoudre les aptitudes de Fafnir et Janus.

**3.18 · 13 décembre 2026** — Enchaînement validé au préalable par l’auteur. 524 tests, typage, lint et build réussis. Résoudre Nirriti et Tiamat avec reprise des cartes imbriquées.

**3.19 · 13 décembre 2026** — Enchaînement validé au préalable par l’auteur. 537 tests, typage, lint et build réussis. Gérer les sélections d’Arachné et les dons d’Athéisme.

**3.20 · 13 décembre 2026** — Enchaînement validé au préalable par l’auteur. 542 tests, typage, lint et build réussis. Isoler les vues privées et rejouer les trois voies de victoire.

| Étape et objectif | Fichiers et tâches | Acceptation et tests |
|---|---|---|
| ☑ 3.1 Figer les données | E `types.ts`, `catalog.ts`, T `catalog.test.ts`, règles. Revoir A1–A18, B1–B10 et les valeurs manquantes avec l'auteur. Versionner le catalogue réel ou son accord explicite pour prototype-1. | 8 runes, 13 Lieux, 28/44/33 cartes, 16 PD uniques, valeurs provisoires identifiées. D03–04 sur catalogue. |
| ☑ 3.2 Créer une partie | E `rng.ts`, `setup.ts`, `invariants.ts`, T `fixtures.ts`. Tirages, stocks, sièges et marché. | Distribution déterministe et refus des configurations impossibles. D01–05, D07. |
| ☑ 3.3 Gérer pièces et ressources | E `pieces.ts`, `resources.ts`, `influence.ts`. Disponibilité, support des Autels, Patriarche, plafonds, échanges atomiques. | Conservation et calcul en temps réel. T01–10 sur primitives, INT03 sur échanges. |
| ☑ 3.4 Définir les décisions | E `actions.ts`, `frames.ts`, `transition.ts`, `index.ts`. Files, options, révisions, sélection, journal et reprise. | Aucune mutation sur erreur. D06, D07, contrôles génériques et INT04 sur sélections synthétiques. |
| ☑ 3.5 Prêcher et prier | E `intention.ts`, `trade.ts`. Rangs, accès, Dîmes, postures, ventes et achats. | A01–08, P1–2, P4. Vérifier les paliers indépendamment de l'effet de chaque Lieu. |
| ☑ 3.6 Résoudre une ronde | E `contest.ts`, `round.ts`. Scan dynamique, unique passage, classement, Communautés et nettoyage. | C01–10 sur états de concours préparés, T06, T09. Aucun Lieu vide ne lance de ronde. |
| ☑ 3.7 Relier les premiers bénéfices | E `places.ts`, `supremacy.ts`. L1, L3–6, Célébration et reprise de carte. | L1, L3–6, A09–12, T01. Même effet accessible en Prière. |
| ☑ 3.8 Résoudre les Bas-fonds | E `stakes.ts`, `pieces.ts`. Mise, collision, transfert et priorité. | L2a–d, T07, C04 sur porteur. Conservation des 100 Pièces. |
| ☑ 3.9 Construire et progresser | E `places.ts`, `altars.ts`. Artisans, Académie, Port. | L7–9, T03–06, construction par Prière sur un Lieu antérieur. |
| ☑ 3.10 Résoudre les derniers Lieux | E `places.ts`, `draw.ts`. Palais, choix privé L11, Caserne, Faille. | L10–13, P3 pour chaque Lieu admissible. Tester les deux faces des huit runes. |
| ☑ 3.11 Fermer un tour | E `endTurn.ts`, `round.ts`. Victoire, marché, Rituels, PJ et nouveau tour. | V01–05, A13, C09, exemple du premier tour de [rules.md](docs/rules.md) en entier. |
| ☑ 3.12 Unifier les cartes | E `cards.ts`, `costs.ts`, `privileges.ts`. Sceaux, piles, passifs, bonus et coûts mixtes. | P1–7, SUP et D04. Défausser, vendre ou révéler ne déclenche pas un passif. |
| ☑ 3.13 Jouer les Miracles | E `miracles.ts`. Sept types, variantes imprimées, ciblage et durée. | M1–7 sur les quatre copies, T07, L2d et A14 des règles. |
| ☑ 3.14 Résoudre les Intrigues de ressources | E `intrigues.ts`, `responses.ts`. I1–7, maxima, dons et destruction choisie. | I1–7, INT03, A12. Sérialiser pendant une réponse. |
| ☑ 3.15 Résoudre les Intrigues de contrôle | E `intrigues.ts`, `contest.ts`. I8–11, priorités et blocage. | I8–11, L2d, C04–05, C10, V02 et V05 par jeu réel de cartes. |
| ☑ 3.16 Anubis et Cthulhu | E `abilities/orcus.ts`, `abilities/saturne.ts`. Sacrifices, retours, gains et réponses. | O1–4, S1–4, SUP. |
| ☑ 3.17 Fafnir et Janus | E `abilities/mercure.ts`, `abilities/uranus.ts`. Déplacements, révélations et Calices. | E1–4, U1–4, C04 et INT04 pour U4. |
| ☑ 3.18 Nirriti et Tiamat | E `abilities/fortuna.ts`, `abilities/mars.ts`. Cartes imbriquées, révélation et Rituels. | F1–4, MARS1–4, INT02 et INT05. |
| ☑ 3.19 Arachné et Athéisme | E `abilities/minerve.ts`, `abilities/poseidon.ts`. Choix multiples et dons. | N1–4, PSE1–4, INT01, INT04. |
| ☑ 3.20 Auditer le moteur | E `view.ts`, `events.ts`, T `integration.test.ts`. Projections et replays de parties préparées pour les trois voies. | Tous les cas D à INT, dont B08–12, et UI01 avec règles branchées. Aucun effet factice, état non terminal bloqué ou fuite privée. |

## 4 · Simulation sans interface

**4.1 · 13 décembre 2026** — Enchaînement validé au préalable par l’auteur. 549 tests, typage, lint et build réussis. Choisir les actions des quatre profils sur vue privée.

**4.2 · 13 décembre 2026** — Enchaînement validé au préalable par l’auteur. 556 tests, typage, lint et build réussis. Simuler avec budgets et rejouer les traces privées sans IA.

**4.3 · 13 décembre 2026** — Enchaînement validé au préalable par l’auteur. 569 tests, typage, lint et build réussis. SIM01 et rejeux 100/100, SIM03 158/160, dont 56/56 duels standard. Deux diagnostics aléatoires atteignent le plafond de 200 tours. Voir [résultats et limites](docs/ai.md).

| Étape et objectif | Fichiers et tâches | Acceptation et tests |
|---|---|---|
| ☑ 4.1 Créer les décideurs | B `policy.ts`, `score.ts`, `tests/ai/policy.test.ts`. Implémenter [les profils](docs/ai.md), générateurs indépendants et réponses. | BOT01–02. Toujours un choix autorisé sur chaque type de fenêtre. |
| ☑ 4.2 Exécuter et rejouer | `scripts/simulate.ts`, `scripts/replay.ts`, `package.json`, `.gitignore`, `tests/ai/simulation.test.ts`. Boucle Node, traces et budgets. | SIM01 sur 4 parties, SIM02, D06. Un échec est reproductible sans IA. |
| ☑ 4.3 Qualifier les parties | `scripts/report.ts`, `tests/ai/campaign.test.ts`, docs/ai.md. Lancer les lots, analyser les blocages et les voies. | SIM01 sur 100 parties et SIM03. N fins pour N départs, rapport par seed et par effectif. Distinguer bilan technique et équilibre provisoire. |

## 5 · Humains sur le même appareil

**Périmètre du 13 décembre 2026.** Sur demande de l’auteur, les étapes 5.1 à 5.5 sont mises en œuvre ensemble pour [Tablettes d’obsidienne](docs/ui-spec.md) uniquement. L’auteur a validé cette première livraison le 13 décembre 2026 après 590 tests réussis, contrôle de types, lint et compilation. Les jalons 6 et 7 étaient hors périmètre de cette livraison.

**Thème B · 14 décembre 2026.** [Registre de la cité](docs/ui-spec.md) remanié avec un plan illustré indépendant de la grille, treize repères, un registre en double page sur grand écran, le repérage des joueurs et des animations de sceaux. Le choix du thème existe par appareil et par humain. Les [tests du Registre](tests/ui/registre.test.ts) vérifient les deux vues, la projection du Port, la transmission et la reprise. Les 610 tests, les types, le lint et la compilation passent. Les contrôles incluent le placement de cinq joueurs au Forum et l’espacement des treize cibles sur petit écran. L’auteur a validé le thème B le 14 décembre 2026 (`238e866`). Les thèmes C à I sont abandonnés. Leurs maquettes restent archivées.

| Étape et objectif | Fichiers et tâches | Acceptation et tests |
|---|---|---|
| ☑ 5.1 Préparer les thèmes | U `themes/registry.ts`, `themes/schema.ts`, `themes/packs/`, `tests/ui/themes.test.ts`. Définir les deux manifestes, polices, vignettes et couleurs. Découvrir les dossiers et valider le contrat. | TH03–04. Un thème de test supplémentaire réutilise une disposition sans modification du sélecteur. |
| ☑ 5.2 Configurer la partie et les préférences | `src/routes/` accueil et setup, U `SeatEditor.svelte`, `ThemePicker.svelte`, `themes/preferences.ts`, `tests/ui/setup.test.ts`. Prévisualiser, choisir par appareil ou par humain et réinitialiser. | TH01–02, UI04 configuration de 2–5 humains, couleurs et runes distinctes, thèmes libres. |
| ☑ 5.3 Présenter le même plateau dans les deux thèmes | `src/routes/game/+page.svelte`, U `Board.svelte`, `layouts/`, `PlaceTile.svelte`, `PlayerRail.svelte`, panneaux et `tests/ui/view.test.ts`. Réaliser la grille et le registre sur un modèle de vue commun. | UI01–02, TH05. Accès aux 13 Lieux, mêmes données publiques, mêmes cibles, contraintes tactiles et contraste documentés. |
| ☑ 5.4 Jouer localement | U `controller.ts`, `PassScreen.svelte`, `ActionDock.svelte`, `HandSheet.svelte`, `tests/ui/controller.test.ts`. Rendre chaque décision et basculer le thème sous le rideau lors des transmissions. | UI01–03, INT01, TH06–08. Toutes les fenêtres dans chaque thème, aucune fuite de main ni perte d'une décision engagée. |
| ☑ 5.5 Reprendre et conclure | U `storage.ts`, `EventLog.svelte`, `ResultSheet.svelte`, `tests/ui/session.test.ts`. Séparer préférences locales, sauvegarde et résultat. | UI03–04 version humaine et TH09. Partie intégrale à deux puis cinq via contrôleur Node, reprise après interruption même si un thème manque. |

**Validation de l’auteur du 19 décembre 2026 · étapes 5.1 à 5.5 sur new_3.** Les deux thèmes retenus, les bandeaux, la pose depuis les lieux, les annonces de phase, les résumés illustrés, les choix de résolution et le délai IA de trois secondes sont validés. Le seuil de Fidèles est vérifié avant le coût de pose sur les treize lieux. Les 628 tests, le contrôle des types, le lint et la compilation passent. La version HTML autonome est à jour.

## 6 · IA dans l'interface

L’auteur a validé le 14 décembre 2026 l’enchaînement des deux étapes sur Obsidienne avec [trois difficultés par IA](docs/ai.md).

| Étape et objectif | Fichiers et tâches | Acceptation et tests |
|---|---|---|
| ☑ 6.1 Composer une table mixte | U `SeatEditor.svelte`, `session.ts`, `tests/ui/seats.test.ts`. Choisir les profils par siège. | UI04, de 1 à 4 IA, au moins un humain, accès à tous les effectifs. |
| ☑ 6.2 Enchaîner les décisions | U `botController.ts`, `TurnBar.svelte`, `tests/ui/mixed.test.ts`. Attendre les réponses humaines, masquer les mains IA et reprendre les flux sauvegardés. | BOT01–02, UI03–04 et TH10. Duel solo complet et table mixte avec don croisé, sans double envoi. |

**6.1 · 14 décembre 2026.** Validation de l’auteur pour les tables solo et mixtes. Les 595 tests, le contrôle des types, le lint et la compilation passent sur `225396e`. Chaque siège accepte un humain ou une IA facile, moyenne ou difficile, avec au moins un humain.

**6.2 · 14 décembre 2026.** Validation de l’auteur pour l’enchaînement automatique. Les 603 tests, le contrôle des types, le lint, la compilation et les contrôles Svelte passent. Six parties complètes avec reprise donnent le même état final que la simulation, dont un duel par difficulté et une partie contre quatre IA. Le don croisé vérifie la confidentialité et l’arrêt sur une réponse humaine. TH10 vérifie la stabilité du thème Obsidienne. La variante Astrale attend ce thème au jalon 5.

## 7 · Colyseus, dernier jalon

| Étape et objectif | Fichiers et tâches | Acceptation et tests |
|---|---|---|
| ☐ 7.1 Ouvrir un salon | `server/index.ts`, `server/RuneRoom.ts`, `src/lib/net/protocol.ts`, `tests/net/lobby.test.ts`. Installer Colyseus, versions, sièges et démarrage. | NET04 et début de NET01 avec clients Node. |
| ☐ 7.2 Synchroniser les choix | `server/projection.ts`, `server/RuneRoom.ts`, `src/lib/net/client.ts`, `src/routes/room/[id]/+page.svelte`, `tests/net/sync.test.ts`. Autorité serveur, IA et projections privées. | NET01–02 et UI01. Replay identique au local, aucune information privée dans le schéma commun. |
| ☐ 7.3 Reconnecter et terminer | `server/persistence.ts`, U `ConnectionBanner.svelte`, `tests/net/resume.test.ts`. Pause, reprise, expiration et résultat selon [multiplayer.md](docs/multiplayer.md). | NET03–05 et TH11, puis suite intégrale et campagne de régression. Partie distante de bout en bout avec deux clients Node et une IA. |
