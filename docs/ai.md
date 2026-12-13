# Joueurs IA et simulation

## Une seule source de décisions

Un adaptateur local, le simulateur ou le serveur appelle `chooseAction(view, options, level, botRng)` et reçoit une action légale et le nouvel état du générateur du siège. Le moteur valide même une décision de bot. Appeler aussi pour Célébration, Prière, transactions, cibles, défausses, réponses imposées, cartes révélées et Communautés. Un humain peut jouer contre 1 à 4 IA ou avec d'autres humains et IA. Le simulateur accepte uniquement des IA.

L'IA reçoit sa projection privée et ses options, sans seed de partie, ordre des piles ni cartes adverses. Les scores utilisent uniquement des conséquences visibles fournies par les sélecteurs du moteur. Une pioche inconnue est évaluée en quantité. Les informations visibles identiques avec le même générateur IA doivent donner le même choix. Ne jamais demander au moteur complet de révéler le futur pour noter une option.

## Profils proposés

- **Aléatoire de diagnostic** — uniforme sur les options légales dans l'ordre canonique, utile pour trouver les interactions rares. Pas de garantie de victoire rapide.
- **Facile** — sur quatre valeurs équiprobables, une donne un choix uniforme, trois la politique standard. Aucun malus caché.
- **Standard** — maximise le score ci-dessous. Les égalités sont départagées uniformément parmi les ex æquo triés. Si seule une décision est possible, la prendre sans consommer d'aléa.
- **Expert** — même base. Pour chaque projet, ajouter 20 si sa réalisation place en tête sur un Lieu menant au seuil de victoire ce tour, retirer 15 si elle laisse sans défense un Lieu où un rival peut gagner ce tour. Retirer 8 si la dépense fait perdre l'accès à la cible de la prochaine pose prévue. Évaluer les forces publiques après paiement, sans supposer de carte cachée. Expérimental tant que les résultats ne montrent pas un avantage.

Un projet est une action suivie de ses propres choix préalables, arrêtée à la première révélation ou réponse adverse. Pour éviter l'explosion combinatoire, conserver par source au plus 16 préfixes à chaque profondeur, triés par score décroissant puis ordre canonique. Pour les choix obligatoires, poursuivre le meilleur préfixe légal, recalculer au changement de vue. Les transactions sont évaluées une par une.

## Politique standard v1

Les poids ci-dessous paramètrent une première stratégie testable. Ils ne modifient aucune règle.

1. Noter la variation de ses ressources visibles en points — Foule 36, Autel 28, Invocation 48, Fidèle 5, Pièce 1, carte en main 3, Privilège 6 + 3 par point de bonus, Suprématie 16, jeton possédé 3 + sa valeur. Ne pas compter deux fois le jeton devenu Autel. Déduire coûts et pertes, sans pénaliser comme sacrifice une simple pose ou un Rituel.
2. Ajouter 1 000 pour franchir une condition de victoire encore non satisfaite, 500 pour retirer à un adversaire sa dernière condition satisfaite. Soustraire la moitié de la meilleure variation adverse (maximum signé sur les autres sièges, zéro si tous inchangés). Ne valoriser un gain de Lieu que s'il est réalisable.
3. En Intention, pour une pose, ajouter le gain net positif de l'effet si elle donne la tête, sinon l'Aumône. Retrancher la valeur du Prêtre engagé divisée par 4. Ne pas recompter un effet déjà en tête. Anticiper L2 par la meilleure destination payable hors collision après mise. Privilégier la reprise aux Taudis à 0 Fidèle (+30 si reprise possible), viser le Port avant 7, puis comparer L7, L12 et L13. Respecter les seuils de PD et l'ordre réel des priorités.
4. Si aucune pose ce tour et une pose légale, prêcher au moins une fois en standard ou expert. Sinon prier dès que le meilleur gain marginal de pose est ≤ 0. En Prière choisir le meilleur bénéfice positif ou renoncer. Acheter ou vendre seulement à gain strictement positif, puis terminer. Célébrer si la récompense nette dépasse d'au moins 10 le score de la meilleure première pose.
5. En Résolution, ajouter la différence de gain local attendu avant et après action, Aumône comprise. Passer si aucun gain strict. Préférer l'effet à l'Aumône seulement si son gain net est supérieur. Donner ou défausser les cartes de moindre valeur en priorité (Intrigue = maximum de 3 et prix de vente, Miracle = 3, scellé inutilisable = 1 pour un Miracle, cartes publiques selon le barème). En choix forcé retenir le meilleur score même négatif. Pour L11 garder la meilleure carte.

## Mode auto sans interface

Commande future `npm run simulate -- --games 100 --seed 1 --players 2,3,4,5 --level standard`. Pilote Node hors SvelteKit, mêmes règles et contrôleurs de décisions. Export JSON par exécution, détails d'échec dans `artifacts/sim/` ignoré de Git. Tests Vitest avec assertions explicites.

- Pour la partie i à partir de zéro, seed = (seed de base + i) modulo 2³². Parcourir cycliquement les effectifs demandés. Couleurs dans l'ordre R01, runes aléatoires sans doublon. Générateur par siège dérivé par XOR de la seed avec le produit uint32 de 2654435761 et (siège + 1), puis même xorshift32. Aucun partage avec le moteur.
- À chaque pas, vérifier les invariants du [modèle](game-model.md), obtenir l'acteur, appliquer une option, enregistrer l'action et vérifier l'avance de révision. État sans action hors victoire, action rejetée, exception ou conservation rompue = échec immédiat. Contrôler aussi les transitions internes en mode test.
- Limites de diagnostic proposées — 200 tours terminés ou 50 000 décisions par partie sans victoire, ou 10 000 transitions automatiques consécutives sans choix. Signaler les répétitions d'état de début de tour en ignorant révision, numéro de tour et ancienneté absolue de Suprématie (conserver l'éligibilité). **Tout dépassement fait échouer le lot**. Ne jamais déclarer une victoire, un nul ou remplacer une seed. Un cycle observé ne suffit pas à conclure que la partie est infinie.
- Échec reproductible — conserver version du moteur, règles, catalogue, politique et paramètres, seed, sièges, flux IA initiaux, historique complet, dernière révision valide, décision litigieuse, état et invariant. `npm run replay -- fichier.json` rejoue uniquement les décisions avec comparaison des états canoniques. Ajouter le cas minimal à Vitest avant correction. Les traces restent privées.
- Exiger N victoires pour N parties du lot de validation. Publier effectifs, erreurs, tours médians et 95e percentile, actions et passes, tours sans progression (aucun gain net de Foule, Autel ou Invocation pour personne), pénuries, durée à zéro Fidèle, première Foule, changements de face et voies de victoire. Compter une victoire une seule fois même avec plusieurs voies, exposer séparément les voies simultanées.

## Lecture de l'équilibre

Distinguer validation technique et étude de balance. Après confirmation du catalogue, comparer des séries homogènes par effectif et politique. Pour chaque composition et seed, faire tourner les runes entre sièges, puis inverser l'ordre. Distinguer avantage de la rune et du PJ initial, corrélés par la PD. En duel tester les 28 paires dans les deux sens. Présenter victoires / participations, intervalles de Wilson à 95 %, distribution des voies, rang du premier passage en Ténèbres et taux de victoire du premier détenteur de Foule. Ne pas généraliser à des humains à partir de seuls bots. Une alerte appelle des replays et des parties humaines avant modification.
