# Cahier Vitest · CULTE

Scénarios à implémenter, aucun résultat d'exécution revendiqué. Vitest en environnement Node, sans navigateur. Les IDs renvoient à [R01–R09](rules.md) et au [contrat TypeScript](game-model.md). Chaque ligne donne état initial, stimulus et assertions. Chaque variante séparée par une barre oblique ou un « puis » qui teste une frontière doit donner un cas nommé ou une étape vérifiée. Employer des tables de données pour les séries.

## Conventions de construction

- Référence sauf précision — sièges A Fafnir rouge, B Tiamat bleu, Lumière, tour 1, A PJ, seed 1, catalogue prototype-1. C puis D puis E sont si besoin des runes distinctes. Substituer la rune indiquée pour une aptitude et sa face, avec une Invocation pour Ténèbres. Jn = jeton de valeur n, P = Patriarche, F = Fidèles, p = Pièces, G = Foules, H = Autel. « Ici » = Lieu actif, par défaut L6 avec un J1 de B.
- Prélever physiquement les cartes et ressources des stocks, construire les zones et files cohérentes. Placer le décideur au bon passage, aucun avantage non mentionné. Geler l'entrée. Pour atteindre le décompte, faire passer les autres et renoncer aux effets non visés. Contrôler les événements si le nettoyage est automatique. Pour un effet isolé, créer l'état de sa fenêtre légitime. Les variantes sont indépendantes.
- **Chaque action admise** doit figurer dans les options, appliquer l'effet une fois, conserver les invariants et une entrée intacte. Tester pour chacune une version hors phase, mauvais acteur et mauvaise révision. **Interdit** = absent des options et rejet `IllegalAction` à l'injection, état, piles et générateur inchangés. Tester chaque coût n à n et n−1 sauf exception explicite. Pour chaque famille ciblée, essayer aussi un ID inexistant, un propriétaire ou une zone interdite. Toute branche de choix doit admettre une suite.

## R01 · Initialisation et aléatoire

| ID | État → action | Attendu |
|---|---|---|
| D01 | 2,3,4,5 sièges → créer | Par joueur J1/J2/J3 et P disponibles, 2 F, 5 p, 0 G, 0 carte, 0 H, Lumière. Stock 2/2/2/3/3 et 7 F par couleur, banque 100−5n, 16 G, SUP libre. |
| D02 | 1 ou 6 sièges, rune ou couleur répétée, seed négative/fractionnaire ou version inconnue → créer | Refus avant distribution. |
| D03 | Trois compositions conseillées → créer | PJ Fafnir, Cthulhu, Cthulhu respectivement. À quatre, Cthulhu a 21 en Lumière contre 19 pour Athéisme (R01). Tester les 16 valeurs du tableau R01 et leur unicité. |
| D04 | Catalogue → distribuer | 28 M, 44 I, 30 P en pile et 3 visibles. Pour chacun des 18 types secrets, a/b libres, c/d scellés. Prix des 11 Intrigues et 33 couples prix/bonus conformes aux tableaux. |
| D05 | Seed 1 / 0 → trois sorties | 270369, 67634689, 2647435461. Deux créations identiques donnent les mêmes piles et le même marché. Tirage mixte respecte les sièges fixes. |
| D06 | Même config et journal → rejouer deux fois, sérialiser à mi-chemin | États, événements et options identiques à chaque révision. Lire les options deux fois ne modifie pas le générateur. |
| D07 | Carte dupliquée, stock négatif, mise sans porteur, siège invalide, révision non entière → contrôler | Une erreur d'invariant nomme précisément la cause. |

## R02 · Prêtres, Autels et stocks

| ID | État → action | Attendu |
|---|---|---|
| T01 | P ici, 2 F, bonus +1 et +2 → prendre SUP puis perdre 1 F | Force 5 → 12 → 11, recalcul sans cache périmé. |
| T02 | P disponible ou sur place → Rituel au bon seuil, puis variantes sacrifice, amélioration, Exorcisme et construction | Rituel légal uniquement si P est disponible et atteint le seuil (R09). Sacrifice, hausse et Autel interdits, Exorcisme laisse P intact. |
| T03 | J4 disponible → +2 avec / sans J5 mobilisable | J5 remplace J4, ancien en stock / hausse interdite et aucun débit. Hausse de J5 interdite. |
| T04 | Seul J5 mobilisable sous H, J2 libre → améliorer J4 | H toujours au même endroit et de force 4, support substitué, J5 obtenu. Aucun cycle d'actions gratuites. |
| T05 | Deux J2 et P sur un Lieu → convertir un J2 | Force passe de 4 + P à 6 + P. Deuxième H de même couleur interdit, H adverse permis. Ni taxe ni coût de pose. |
| T06 | H seul → résoudre puis nouveau tour | H remporte, persiste, ne compte pas comme Prêtre. Avec Noviciats vaut 5. |
| T07 | J3 avec +7 temporaire et mise 8 ici → échange vers 5 puis sortie | 12 jusqu'à la sortie, mise préservée par échange, ensuite bonus nul et mise à la banque. |
| T08 | 8 F / 9 F → gain simple de 3 | 9 F / gain isolé indisponible. Perte imposée de 2 à 1 F → 0. |
| T09 | Banque 1 p, deux Aumônes de 2 → distribuer | Premier perdant selon PJ reçoit 1, suivant 0, aucune dette. Banque vide → vente interdite. |
| T10 | 16 G distribuées à cinq joueurs pendant le tour → tenter M6 ou L12 | Aucun gain proposé, aucun coût payé. Restituer une G réouvre les options. |

## R03 · Intention, Prière et Suprématie

| ID | État → action | Attendu |
|---|---|---|
| A01 | 2 F au départ → lister les poses puis prêcher | L1–6 uniquement, un seul Prêtre, main à B. Plusieurs de A sur le même Lieu admis aux passages suivants. |
| A02 | Pour chaque L1–13 → prêcher au seuil R05 puis un en dessous si positif | Autorisé au seuil seulement. À 0 F les trois premiers Lieux restent ouverts. |
| A03 | Trois poses dont P, 2 F → quatrième à L4 / L1 | Trois gratuites. L4 et L1 autorisés, reste 1 F. Après la prière adverse, à 3 F, la quatrième pose à L8 est autorisée et laisse 2 F. À 0 F sans exemption seule la Prière est possible. |
| A04 | A, B, C → A prie sans pose, B puis C posent | A couché, saute sa prochaine pose. Si les autres ont prié B peut agir de nouveau seul. |
| A05 | P posé → prier puis terminer toutes les transactions | Couché sur place, relevé avant L1. Aucun joueur ne prie deux fois. |
| A06 | 0,1,2,3,4 G, 0 F → prier | Maximum de Lieu respectif aucun, 3, 6, 9, 9 sous réserve des cibles. Paliers inférieurs admis. Un effet ou renoncement, aucune G consommée, aucun droit adverse. |
| A07 | 0 G, 5 p, I3c → prier, vendre, acheter P5, terminer | 20 puis 9 p, carte sous I, P5 public, emplacement vide. Vente de Miracle interdite. |
| A08 | 30 p, P5 et P6 visibles → acheter les deux puis tenter même emplacement | 7 p, deux trous, seconde prise du même ID interdite. Aucune transaction après clôture. |
| A09 | Début avec SUP obtenue au tour précédent → célébrer chaque option séparément | +4 M / +3 F / +3 I / un jeton choisi 1–5 / +20 p. Si valeur épuisée la retirer. Décliner conserve la possibilité au tour suivant. |
| A10 | SUP acquise ce tour / déjà retournée → ouvrir Célébration | Aucun choix. Détenteur garde +7. Retrait et acquisition nouvelle réarment seulement au prochain tour. |
| A11 | A célèbre, H seul L3, H de A et J1 de B L4 → résoudre | L3 ignoré, B gagne L4 et prend SUP. A reste exclu, aucune Aumône, action, Communauté ou transaction ce tour. |
| A12 | Célébrant possède H ici et 1 G → B joue I5 | A perd sa G. S4 peut imposer un don malgré la Célébration. |
| A13 | Tous prient sans pose ni achat, aucun H → terminer | Aucun Lieu, tour +1, PJ inchangé, pas de victoire inventée. |

## R04 · Confrontation

| ID | État → action | Attendu |
|---|---|---|
| C01 | PJ B, ordre A/B/C, seul A sur place → ronde | B, C, A agissent chacun une fois, absents inclus. Passer ou jouer interdit une deuxième action ici. |
| C02 | L1 vide, L2 occupé, L7 vide → envoyer de L2 à L7 | Aucune fenêtre L1, L7 devient actif à son arrivée, ordre croissant strict. |
| C03 | A J1+J2, B J3 → décompte | A gagne 3–3 par PD. Fafnir Ténèbres bat Cthulhu Lumière à égalité. |
| C04 | Égalité avec U1 → comparer, puis variante avec mise, puis I11 | PD inférieure gagne, mise prioritaire sur U1, contrôle prioritaire sur mise. Gain de Fidèle U1 conservé. |
| C05 | A seul quitte via M4 → finir la ronde | Les autres peuvent encore agir. Sans retour ni contrôle, aucun vainqueur ni Aumône. |
| C06 | A gagne L6, refuse, B a P3-06, C a un H perdant → B accepte / refuse | A rien. B +6 sans Aumône / +2 seulement. C +2 après effet. Aucun report automatique au second. |
| C07 | B avec P seul valant 0 et Communauté, A gagne → décompte | B présent, Aumône oui, Communauté non. Si B seul sans A il peut gagner avec 0. |
| C08 | A gagne avec sa Communauté → accepter | Effet une fois. B sans Communauté ne l'obtient jamais même en cas de refus. |
| C09 | J3 sur L1 → nettoyer puis payer un Rituel L3 | Disponible dès L1 nettoyé, ensuite sur fiche, inutilisable à L4, libéré après tour non gagnant. |
| C10 | B joue I10, C contrôle en étant absent → résoudre | C vainqueur enregistré, aucun effet, aucune Communauté, aucune Aumône. |

**Précision de test pour C07.** Dans le catalogue prototype-1, chaque Communauté ajoute 1 à la force du Patriarche. Tester la présence, la victoire et l’Aumône à zéro sans cette carte. Vérifier séparément le seuil de Communauté sur un décompte préparé à zéro, puis à un.

## R05 · Treize Lieux

Pour chaque ligne, vérifier aussi le refus, l'Aumône exacte R05 pour chaque autre présent, et le même effet sans Aumône par Prière quand accessible. Tester le droit indépendant de chacune des 12 Communautés.

| ID | État → action | Attendu |
|---|---|---|
| L1 | Sommet M2a → accepter | M2a en main, pile −1. Pile vide → refus seul. |
| L2a | P sur L2, 13 p et 0 F → payer 13 | P à L13 avec 13 bloquées, gagne même face à 20, mise restituée à la banque, Invocation échoue. Tester aussi 3 légal, 2/14 ou fonds insuffisants interdits. |
| L2b | H seul ou I11 sans Prêtre sur L2 → demander mise | Impossible. Même contrainte avec 1 G en Prière. |
| L2c | Deux porteurs à destination 9 par Prière puis confrontation → arrivée du second | Les deux disponibles immédiatement, 18 à la banque, aucune priorité. Tester même couleur et arrivée ultérieure d'un troisième. |
| L2d | Porteur → déplacer, retirer, convertir ou contrôler | Mise retourne à la banque dans chaque variante. I9 la donne au joueur de la carte. |
| L3 | 8 F → accepter | 9 F, P gagne immédiatement 1. |
| L4 | SUP chez B → accepter par victoire / Prière avec 2 G | B perd 7 de force de P, A gagne 7. Aucune Communauté L4. |
| L5 | Choisir gain / hausse | J1 disponible / J2 disponible ou ici passe J3. P, fiche, autre site ou absence de stock interdits. |
| L6 | 5 p → accepter | 11 p si banque suffisante. Avec 2 en banque, 7 p. |
| L7 | 5 p, J1 ici et J2 L9 → choisir J2 | H L9, reste 0 p. Essayer aussi ici. En Prière à 3 G, autoriser L3 s'il y a un jeton. |
| L8 | 11 p, J1 disponible ou ici → payer 5 / 11 | J3 et 6 p / J5 et 0 p. Cible à L9, sur fiche ou P interdite. |
| L9 | 11 p, 6 F → payer 5 / 11 | 8 F et 6 p / 9 F et 0 p. |
| L10 | Deux cases visibles → en choisir une | Acquisition gratuite, seul l'emplacement choisi se vide. Palais vide → aucun choix de carte. |
| L11 | Pile [I1a,I2a,I3a] → garder I2a | Main +I2a, pile [I1a,I3a], aucune fuite. Avec une seule carte la garder, avec zéro aucun effet. |
| L12 | 2 F et G en réserve → accepter | 0 F, +1 G. À 1 F refus seul. |
| L13 | Pour chaque face de chaque rune, Influence PD−1 / PD / PD+1 → tenter | Échec / réussite / réussite. Première retourne la fiche, seconde coche V3. Contrôle ou Communauté sans force suffisante échoue aussi. |

## R06 · Fin

| ID | État → action | Attendu |
|---|---|---|
| V01 | 4 / 5 / 6 H, 3 / 4 / 5 G, 1 / 2 Invocations → contrôler séparément | Gagne à partir de 5 H, 4 G ou 2 Invocations. Aucun arrêt avant fin. |
| V02 | 4 G puis perte par I5 avant L13 → contrôler | 3 G, ne gagne pas. Même essai avec 5 H puis Vandalisme. |
| V03 | Cthulhu Lumière 5 H, Fafnir Ténèbres 4 G et 5 H, Anubis Ténèbres sans condition → finir | Fafnir gagne par PD 22 avec deux voies. Aucune réfection du marché ni nouvelle action. |
| V04 | Marché plein / [X,vide,Y] et pile [A,B,C,D] → finir sans victoire | Inchangé / marché [A,B,C], pile [D,X,Y]. Avec pile insuffisante, laisser les trous restants. |
| V05 | B gagne L7, A gagne L11 sous I10, L13 vidé sans gagnant → finir | A PJ. Poses et prières réinitialisées, fiche libérée, Autels permanents. |

## R07 · Cartes

Appliquer à chacun des types M et I un test en Lumière a/b accepté, c/d refusé, en Ténèbres les quatre acceptés avec cibles légales. Après jeu vérifier effets, retour sous la bonne pile et consommation d'une seule action. Pour chaque Intrigue vérifier aussi la vente des quatre exemplaires au prix R07, sans effet ni passif.

| ID | État → action | Attendu |
|---|---|---|
| M1 | 2 F, P disponible, L6 → poser | P ici, sans taxe ni progression du rang. À 1 F interdit. |
| M2 | 3 F, J2 L6 → L9 / L10 avec Mentor / L6 / L1 | Seulement L9 légal parmi ces choix. À L13 aucun déplacement. |
| M3 | J5 → renforcer de 2 / 7 | 7 / 12 ici, reste J5 au retour. P exclu. |
| M4 | P ici et 1 p → retirer | P disponible, 8 p. Si P adverse ou absent interdit. |
| M5 | 3 F et J1 → construire | 0 F et H immédiat de force 4. H propre déjà là, P seul ou 2 F interdisent. |
| M6 | 4 F, 3 G → jouer | 0 F, 4 G, vérifier que le tour continue. |
| M7 | 8 F et 0 p → choisir sur chacun des quatre exemplaires | 9 F ou 4/7/4/7 p sans cumul. À 9 F seule branche Pièces si banque alimentée. |
| I1 | B plus riche avec 9 / 8 p → jouer | A prend 5 / 4. A seul premier → aucun transfert. Maximum partagé interdit. |
| I2 | J1,2,3,4,5 répartis entre couleurs et P → jouer | 1,1,1,2,3 si stock permis, P intact. Si une seule couleur manque de jetons, annuler le lot entier. Sans jeton interdit. Un J1 seul suffit et conserve son identifiant, sa mise et son bonus. |
| I3 | B a 3 cartes, A 2 dont I3, B a 1 G, 2 H, 1 F → jouer | B choisit un H à perdre et finit à 0 G, 1 H, 0 F. Ignorer Privilèges et SUP. Tester égalité interdite avant sortie de I3 et A unique maximum. |
| I4 | Présents A 1 F, B 3 F via H, C absent 4 F → jouer | 0,1,4 F. Aucune présence → interdit. |
| I5 | A 0 G, B 2 G présents, C absent 1 G → jouer | 0,1,1 G. |
| I6 | B influent a M1 et P5, C influent main vide, D absent → jouer | B choisit M1, A la reçoit. P5 exclu. Sans donneur admissible interdit. |
| I7 | B a le P le plus fort et deux Privilèges → choisir P5 | Bonus et propriété transférés. Égalité ou B sans Privilège interdit. A seul maximum → aucun transfert. |
| I8 | H ici, H antérieur seulement → jouer | Tous les H ici détruits, antérieur conservé. H ultérieur même célébrant ou aucun ici → interdit. |
| I9 | B porteur de 6 ici → jouer | A reçoit 6, B récupère son Prêtre. Sans mise interdit. |
| I10 | Lieu actif avec Communauté → jouer | Plus de bénéfices ni Aumône, seconde I10 interdite, décompte maintenu. |
| I11 | A absent, P, jetons et H ici → contrôler | Tous les Prêtres reviennent, H reste. A gagne. Un contrôle ultérieur de B l'emporte même si seul H reste. |

## R08 · Privilèges

| ID | État → action | Attendu |
|---|---|---|
| P1 | Chaque Personnalité, 0 F → première pose sur 7 à 13 | Seul le lieu correspondant est débloqué par la carte. Quatrième pose payante à 0 F interdite. Aucun passe-droit M1/M2. |
| P2 | Sauf-conduit 4 / 5 / 6 → poses de rang 4 à 7 | Seul rang imprimé gratuit. Avec 0 F au rang couvert L1 autorisé. |
| P3 | Chaque Communauté, 1 Influence perdante puis 0 → demander effet | Autorisé seulement à 1 ou plus et après le vainqueur. Vérifier remplacement ou conservation de l'Aumône. |
| P4 | Deux Dîmes couvrent L2, A a 1 p → poser P | Un seul paiement au premier créancier, pose maintenue. À 0 p aucune dette. Aucune Dîme sur son propre placement, H ou M1. |
| P5 | A détient Exilés → B joue puis A joue I1 | Seul le jeu de A donne 1 F, y compris via aptitude. Ni vente ni révélation impossible ne déclenche. |
| P6 | H multiples, Noviciats → défausser la carte | Chaque H passe de 5 à 4, P perd 2 et carte sous pile. |
| P7 | A détient Magus → jouer M4 puis tester un jeu de B | A gagne 7 + 3, aucune prime sur jeu de B. |
| SUP | SUP et P5 → défausser pour U1 | SUP en réserve, P5 sous P, P perd 8 de bonus, gain U1 distinct. |

## R09 · Aptitudes par rune

Pour les 32 lignes, tester face opposée, mauvais propriétaire, coût incomplet et deuxième action interdits. Vérifier que les sacrifices quittent le joueur, qu'un Rituel reste sur fiche, et qu'un choix illégal n'encaisse aucun coût. J désigne ici une pièce disponible pour le coût et locale pour la cible.

| ID | État → action | Attendu ou frontière |
|---|---|---|
| O1 | 2 F, J2 sacrifié, P et deux J adverses ainsi qu'un H ici → activer | 5 F, H ignoré. J1 en coût interdit. |
| O2 | 1 F, J4 ici → drainer | J5 disponible, 0 F, +2 p, quitte le concours. P interdit. |
| O3 | Sacrifier J1, deux Lumières et une Ténèbres ont 1 G → activer | 0,0,1 G, +1 M. J2 refusé. |
| O4 | 2 F, deux J disponibles et P disponible → activer | 0 F, nouveau J3. Avec 0 ou 6 disponibles ou valeur épuisée, 0 F et aucun gain. |
| S1 | J3 disponible, J4 ici → sacrifier J3 | J5 ici, J3 en stock, fiche vide. |
| S2 | 5 F, J2 ici, P et deux J disponibles → activer | H ici, 0 F, deux J en stock, P intact. Refaire sans J disponible. |
| S3 | 2 cartes, 8 F, soldes 7/6/13 → Réveil | Cartes rendues, 9 F, soldes 0/6/6. |
| S4 | 5 F, B Lumière avec SUP et 1 G, C Ténèbres, D Lumière sans carte → activer | B perd sa G et peut donner SUP. C intact, D n'attend pas de réponse. |
| E1 | 6 p, J4 ici L6 → déplacer | J5 L7, 0 p, même sans 3 F. J5, P et départ L13 interdits. |
| E2 | 2 p, défausser M1, sommet I3 → révéler | 15 p, I3 dessous, pas de Complot ni Exilés. |
| E3 | 2 F, Lumières avec 4 et 9 p, Ténèbres avec 8 → Raid | +11 p et 0 F, adversaires 0/2/8. |
| E4 | 15 p → Saccage | 0 p, +1 G, +2 M. |
| U1 | Deux cartes, 3 F, forces 2/2/5 → Calice | 4 F, plus faible PD parmi les deux 2 gagne. Variante porteur prioritaire. |
| U2 | 7 p, deux J, P et H ici → activer | 0 p, +3 M, H exclu. |
| U3 | Sacrifier J4 → activer | +4 I, jeton en stock. |
| U4 | 9 cartes mixtes, H allié et adverse ici, H ailleurs → activer | +2 G, deux H en stock, H ailleurs intact. À 8 cartes interdit. |
| F1 | 2 F, pile [a,b,c,d] de M → activer | Ajouts d,c,b dans cet ordre, reste a. Inclure un Miracle juste défaussé. |
| F2 | 2 cartes, 11 p, P5 et P6 visibles → choisir | P5 seulement, 11 p conservées, trou au marché. |
| F3 | J4, pile [I9,I6,I4,…], sans mise, donneur présent → activer | I9 ignorée, I6 suspend pour don, I4 ensuite, trois cartes dessous dans l'ordre. Exilés deux fois si détenu. J5 interdit. |
| F4 | P vaut 16, J5 en réserve → activer | P sur fiche, J5 ici, +1 G. À 15 ou sans J5 mobilisable interdit. |
| MARS1 | 3 p, M1a et I4c → défausser M1a | I4c jouée en Lumière, 0 p, deux cartes remises. Même carte pour les deux rôles ou carte jouée non scellée interdites. |
| MARS2 | Rituel J3, reste 0/2/4 J disponibles et P → activer | Rendre 0/2/3 J choisis, P intact, poser J5 de réserve. Sans Rituel possible interdit. |
| MARS3 | 3 cartes, Tiamat présente, rival via H, absent, chacun 1 G → activer | 0/0/1 G. |
| MARS4 | J5, M4 et cible → activer | J5 sur fiche, M4 jouée avant pioche de 2 M. Aucun Miracle légal ou Rituel de 4 interdit. |
| N1 | Pour n de 1 à 5, n F → ordonner | 0 F, Jn ici même au-delà du seuil d'accès. n = 0 ou 6 et valeur épuisée interdits. |
| N2 | Rituel J3, P ici L12 → déplacer | P L13 et +1 p. Rituel 4 ou départ L13 interdit. |
| N3 | 2 p, 2 cartes et 5 Prêtres disponibles → choisir 4 puis variante 5 | 4 / 5 ici, paiement unique. Moins de 4 ou doublon interdits. |
| N4 | J3, trois piles non vides → sacrifier | +3 p, +1 I et +1 M en main, premier Privilège public sans toucher au marché. J2 interdit. |
| PSE1 | Rituel 4, seul H rival ici → activer | +1 F. Un P adverse même de force 0 interdit le déclenchement. |
| PSE2 | 2 F et I6 avec donneur → activer | 0 F, don avant retour de I6 puis +1 I et +3 p. Sans I jouable après paiement interdit. |
| PSE3 | P vaut 15, deux adversaires Lumière ont une carte, un Ténèbres également → activer | Deux dons choisis par les victimes, aucun du Ténèbres. P à 14 interdit. |
| PSE4 | 3 cartes, J2 ici, aucun H → activer | H immédiat. H adverse ou allié, ou P seul, interdisent. |

## Pénuries et suites conditionnelles

| ID | État → action | Attendu |
|---|---|---|
| B08 | Aucune Intrigue en pile → E2 en défaussant M1 / I1 | Premier choix interdit, second légal, révèle I1 et gagne 5 p après coût. |
| B09 | Piles M ou I vides → F1, U2, U3, F3. Aucune victime admissible → S4, E3, PSE3, MARS3 | Sources absentes. Réintroduire une cible ou une carte selon le cas pour les rendre légales. F1 avec 1 M ne pioche que celle-ci. |
| B10 | Banque vide, P porteur de 6 p → M4 | Mise libérée puis gain plafonné à 6. Sans mise ni Pièce, M4 interdit. |
| B11 | A joue I7 et prend Exilés au rival dominant → résoudre | A gagne 1 F après le transfert. Aucun bonus pour le rival. |
| B12 | A détient SUP retournée, récupère L4 → résoudre | Pas de nouveau bonus ni de nouvelle Célébration, ancienneté conservée. |

## Intégration, simulations, contrôleurs et réseau

| ID | État → action | Attendu |
|---|---|---|
| INT01 | PSE2 → I6 à deux donneurs dont le suivant dans la ronde, sauvegarde entre dons | Reprise au deuxième donneur, un seul débit, un seul passif et pioche, puis prochaine action normale. |
| INT02 | Pile de I réduite à une carte → F3 | Trois révélations successives de la même carte si elle revient, jamais de quatrième. Pile vide au départ → F3 interdite. |
| INT03 | Exorcisme collectif libère un J3 requis pour un J5 → résoudre dans les deux ordres | Même résultat. Si trois J1 déjà indisponibles pour une baisse à 1 et aucun support mobilisable, rejet global. |
| INT04 | Dernière carte défaussée rend impossible l'action intégrée → lister les préfixes | Aucun préfixe sans suite. Tester N3 avec quatre choix exacts et U4 avec neuf cartes sans énumérer toutes les permutations. |
| INT05 | I3 pendant F3, deux H possibles → choisir, rejouer depuis réponse | Une seule destruction, aucune carte en double, reprise correcte de F3. |
| BOT01 | Options identiques et mains adverses permutées sans changer tailles → exécuter chaque politique | Même action et même flux IA. Le générateur du moteur est inchangé. |
| BOT02 | Victoire disponible, alternative +6 p → choix standard. Variante 0 F sans carte → choix de pose | Priorité à la victoire, reprise aux Taudis si gagnable. Tester aussi don obligatoire, fin d'achat et refus de Communauté. |
| SIM01 | 4 parties standard seeds 1–4, puis 100 seeds 1–100 à effectifs cycliques → simuler | 4 puis 100 victoires, aucun état invalide, aucune action rejetée. Replay identique de chaque fin. |
| SIM02 | Politique qui prie et termine systématiquement, plafond réduit à 3 tours → simuler | Lot en échec, diagnostic et trace rejouable, aucun nul ni victoire. Même exigence pour budget d'actions ou invariant violé. |
| SIM03 | Lots par profil, tous les effectifs et 28 duels permutés → analyser | Rapports par politique et composition, aucune exclusion de seed. Tout lot de validation exige N fins pour N départs. |
| UI01 | Vue d'un adversaire et d'un décideur L11 → projeter | Pas de face, d'ID caché, de choix privé ni de seed adverse. Nombres de cartes et bonus publics exacts. |
| UI02 | Sélection J2, coût de quatrième pose → changer les options puis confirmer deux fois | Cibles dérivées uniquement des options à jour, sélection périmée effacée, un envoi au maximum. |
| UI03 | A → B, reprise après masquage, puis don à A → piloter la transmission | Rideau avant chaque nouvel humain, ancienne main supprimée. Passe seule automatique et journalisée. |
| UI04 | Configuration solo, mixte et 5 humains → dérouler un journal complet | Bons contrôleurs, aucune main IA affichée, historique filtré, fin exacte. Sauvegarde incompatible → message explicite. |
| UI05 | Obsidienne, plusieurs présences dont deux au même Lieu → repérer un pseudo | Les treize Lieux restent consultables. Tous les Lieux du joueur ressortent, les rivaux et les valeurs d’influence restent lisibles. |
| UI06 | Parcourir les exemplaires de cartes et les treize Lieux → rendre les fiches | Image locale présente et effet en français sur chaque carte, valeurs propres aux variantes. |
| UI07 | Pose, décompte, effet et série de trois Intrigues de Nirriti → préparer les animations | Bon pseudo, jeton et Lieu, gain public et trois cartes dans l’ordre. Aucun contenu de main privée. |
| UI08 | Un rival atteint quatre Foules pendant le tour → consulter sa fiche | Seuil provisoire annoncé. Pas de vainqueur avant le contrôle de fin de tour. |
| NET01 | Deux clients et une IA → démarrer, synchroniser puis rejouer localement | Même résultat et révisions. Aucune fuite de pioche, choix ou main privée, même pendant F3 et L11. |
| NET02 | Requête répétée, révision périmée, acteur erroné, commande invalide ou simultanée → traiter | Un seul effet accepté, accusé idempotent, rejets sans mutation. |
| NET03 | Déconnexion au milieu d'un don → reconnecter avant 120 s / laisser expirer | Pause, reprise exacte au même siège / interruption sans vainqueur. |
| NET04 | Version incompatible, salle pleine, doublon de couleur, client non prêt → tenter départ | Admission ou démarrage refusé selon le cas. |
| NET05 | Projection privée en retard, redémarrage depuis instantané, panne d'écriture → synchroniser | Désactiver l'envoi jusqu'à révisions égales. Replay et déduplication préservés, aucune confirmation de transition non durable. |

## TH · Thèmes individuels et extensibilité

Tester en Node avec Vitest, stockage simulé et projections contrôlées. Pour chaque thème découvert, comparer les identifiants des Lieux accessibles, des informations disponibles, des cibles et des commandes au modèle de vue commun. Les différences de mise en page sont attendues. Voir [le contrat des thèmes](themes.md).

| ID | État → action | Attendu |
|---|---|---|
| TH01 | Reprendre une partie avec un ancien thème | La Cité Éternelle par défaut, trois choix dans Apparence. Vérifier les jetons avant et après une pose, puis au bilan. |
| TH02 | Défaut Cité, A choisit Rapport de force, B hérite, C choisit Rapport de force → réordonner les humains avant départ | Les choix suivent les personnes, doublons autorisés. Réinitialiser A rend le défaut à A sans changer C. |
| TH03 | Ajouter un dossier de test Jade avec la disposition grille et sans illustration de L9 → découvrir les manifestes | Jade apparaît automatiquement dans le bon ordre et hérite du pictogramme du Port. Aucune inscription dans le sélecteur. |
| TH04 | Injecter un doublon, une disposition inconnue, un champ obligatoire absent, un chemin hors dossier ou un contraste insuffisant → valider séparément | Échec explicite avec dossier et champ. Vérifier texte à 4,5:1 et contrôles à 3:1 sur les couples de couleurs réellement employés. |
| TH05 | Tour 2 des maquettes, L9 ouvert, J2 proposé → parcourir toutes les dispositions | Même accès aux 13 Lieux, mêmes cibles légales et verrouillées, projection 2 contre 1, même coût, fiche du Port et confirmation disponibles. Aucun débit, événement, changement de révision ni consommation de seed. |
| TH06 | Pour chaque fenêtre du moteur et chaque thème → présenter la même projection puis soumettre le même choix | Même ensemble de commandes, mêmes états et événements après action, même replay. Vérifier L11, les dons, les Communautés et le refus. Aucune main adverse dans les aperçus. |
| TH07 | A en clair, B en sombre → don imposé à B, puis retour à A | Rideau avant chaque nouvelle vue, suppression de la main précédente, bon thème après confirmation. A retrouve la décision engagée, aucun second paiement. |
| TH08 | Ouvrir un aperçu puis changer de révision ou de siège, retarder une ressource du thème précédent → terminer son chargement | Nouvelle projection prioritaire. Ni réapparition d'une sélection obsolète, ni levée du rideau, ni envoi automatique par l'aperçu. |
| TH09 | Sauvegarder puis reprendre, changer de partie, retirer un thème, simuler un stockage indisponible → résoudre les préférences | Choix par siège restauré seulement pour la même sauvegarde. Repli vers le défaut puis Obsidienne. Mode mémoire signalé, partie intacte. |
| TH10 | Un humain en Rapport de force et trois IA → enchaîner des décisions automatiques puis reprendre | Hors résolution, les décisions IA attendent OK. Pendant la résolution, les actions publiques rejoignent directement le bilan du lieu. Thème humain stable, aucune préférence IA. Les traces de simulation et les flux aléatoires restent identiques. |
| TH11 | Deux clients en salle avec thèmes différents → changer de thème au salon, pendant une commande puis se reconnecter | Aucun message de thème, aucune perte de confirmation, aucun double envoi. Le rival conserve son affichage, chacun retrouve sa préférence locale. |
| TH12 | Même ronde sur les trois plateaux → départage, gain et Aumône puis passage au lieu suivant | Couronne sur le lieu terminé. La fiche et le bilan rappellent le décompte avant nettoyage. Une ligne par bénéficiaire, aucune main privée. |
| TH13 | Calice, mise, Prise de contrôle, Inquisition, puis Communauté acceptée ou refusée dans des parties distinctes | Motif du décompte conforme à R04, blocage explicite, aucun cumul indu entre Communauté et Aumône. |
| TH14 | Quatre joueurs, pouvoir de Nirriti, passes, Marché puis nouveau tour → parcourir la ronde sur chaque thème | Seules les décisions antérieures sont visibles, pouvoir expliqué une fois, cartes privées masquées. Quatre fiches au bilan avec les soldes et les variations propres au lieu. |
| TH14a | Résolution du Marché avec plusieurs Prêtres et présences aux lieux 10 à 12 | Les treize tuiles restent accessibles. Chaque groupe de jetons porte le pseudo de son propriétaire. Le lieu actif montre les emblèmes, la somme et les catégories des actions. |
| TH14b | Prévisualiser Drain de vie, Poser, Renforcer, Retirer ou Exorcisme | Le choix local ne change pas la révision. La confirmation utilise une cible proposée par le moteur et conserve la chronologie publique. |
| TH14c | Comparer Voie de la loyauté, Foule et Larcin dans les choix et les actions précédentes, puis jouer Gain et Poser | Deux colonnes sur mobile. Coût rouge ou gratuit gris, bénéfice vert. Les choix de cible gardent la carte jouée, les gains publics indiquent le montant et aucune carte privée transférée n’est identifiable. |
| TH14d | Décompter un lieu après un pouvoir, un passage volontaire et un passage automatique | Pendant le choix de l’effet, chaque joueur figure avec son intervention, « Passe » ou « Pas de décision ». Les sélections privées restent masquées. |
| TH14e | Résoudre un lieu en laissant un Prêtre sur le lieu suivant | Le bilan des Prêtres en main inclut le retour du lieu résolu et exclut le Prêtre encore sur le plateau. |
| TH14f | IA en résolution, carte Gain, pouvoir de Nirriti, puis Inquisition sur un autre lieu | La tuile attend OK sans délai. Le décompte montre la carte et le pouvoir avec leur coût et leur bénéfice. Si le lieu se termine immédiatement, le bilan montre l’Inquisition. |
| TH14g | IA 2 passe, seule aux Taudis avec 3 d’influence | « Passe » reste dans la ronde. « Récompense du lieu » explique le choix de l’IA et attend OK. Accepter rapporte 1 Fidèle. |
| TH14h | Dans chaque thème, jouer Renforcer, puis vérifier Duplicité avec Gain, plusieurs Intrigues et une carte qui clôt le lieu | Attendre le choix public. Montrer la carte illustrée, son texte, la cible et le bénéfice avant le bilan. Avec Duplicité, montrer Gain et les 4 Pièces choisies dans la fenêtre du pouvoir, même pour un solde de +1. Préserver la défausse secrète. Conserver les cartes dans l’ordre du jeu. |
| TH15 | Sur La Cité, plateau de placement puis tuile agrandie → examiner les commandes | Aucun Prêtre sélectionnable avant le choix du lieu. Les choix et l’influence projetée apparaissent après ouverture du lieu. |
| TH15g | Rapport de force clair et sombre, de deux à cinq joueurs → ouvrir un lieu, changer de Prêtre, de filtre et de lieu | Toutes les lignes sont repliées au départ. Chiffres et barres reprennent la couleur du joueur. Un lieu vide ne compte jamais dans « En tête ». Seul le lieu ouvert montre la projection. En haut, fiches carrées avec portrait, ressources et jetons, joueur actif en premier. Vérifier le défilement horizontal à quatre ou cinq joueurs sur téléphone. Prière en haut, aucune commande fixe en bas. Vérifier la mise prioritaire, le seuil, la confirmation payante, le rideau et la résolution. |
| TH15a | Poser au même lieu deux Prêtres identiques et un Prêtre adverse de même force, puis transmettre l’écran | Les treize lieux restent présents. Seul le dernier jeton porte le halo jusqu’à OK. Le joueur suivant voit le plateau public et confirme son identité avant de voir sa main. |
| TH15b | Quatrième pose payante du Patriarche et enchaînement des poses IA | Un bilan par pose avec le bon joueur, le bon jeton, l’influence et les coûts. Contrôle visuel du halo continu et de l’anneau fixe avec réduction des animations. |
| TH15c | Ouvrir le Port, sélectionner un jeton, puis toucher un lieu verrouillé | Les treize lieux restent présents. La tuile montre les jetons, l’influence prévue et le départage aux PD. Un lieu inaccessible explique le seuil et ne propose aucune pose. |
| TH15d | Quatrième pose au Patriarche avec 3 Fidèles, annuler puis confirmer. Refaire avec le Sauf-conduit P2-04 | L’alerte annonce 1 Fidèle et un solde de 2. Annuler conserve le jeton et les 3 Fidèles. Confirmer laisse 2 Fidèles et une force de 2. Avec le privilège, pose directe sans alerte, 3 Fidèles et force de 4. |
| TH15e | Ouvrir puis reprendre un placement solo contre des IA sur téléphone | La Cité s’ouvre directement. Le joueur actif figure en premier, Prier est dans l’en-tête et le bas du plateau est libre. Les cartes privées sont consultables dans sa propre fiche. |
| TH15f | Sur téléphone, examiner l’en-tête du placement, une pose puis un bilan avec retours et départs | Prier et Tour ont le même corps. Le bandeau mesure 44 px hors zone de sécurité. Seuls les halos des jetons pulsent sans changer de taille. Le cadre doré, les cases et les signes restent fixes. En mouvement réduit, les halos restent fixes. |
