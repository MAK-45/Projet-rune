# RUNE · Thèmes par joueur

**Neuf thèmes validés le 13 décembre 2026.** [Comparer les neuf vues](maquettes/comparatif-neuf.png) ou les consulter par série ([A à C](maquettes/comparatif.png), [D à F](maquettes/comparatif-DEF.png), [G à I](maquettes/comparatif-GHI.png)). Le choix appartient à la personne qui regarde l'écran. Il couvre tout ce qu'elle voit, y compris les éléments des adversaires. Deux joueurs peuvent choisir le même thème. Une rune, une couleur ou une place à table ne détermine jamais le thème.

| Identifiant stable | Nom affiché | Disposition du plateau | Accès aux treize Lieux |
|---|---|---|---|
| `obsidienne` | [Tablettes d'obsidienne](maquettes/A-obsidienne.png) | `grid` | Grille numérotée, détail sous la grille, Faille sur toute la largeur. |
| `registre` | [Registre de la cité](maquettes/B-registre.png) | `list` | Plan illustré à treize repères et registre détaillé. Onglets sur téléphone, double page sur grand écran. |
| `astrale` | [Procession astrale](maquettes/C-astrale.png) | `constellation` | Scène centrée sur un Lieu, précédent, suivant et bouton permanent « Tous les lieux ». |
| `archipel` | [Archipel d'écume](maquettes/D-archipel.png) | `map` | Carte par secteurs, repères numérotés et index « Tous les lieux ». |
| `arcade` | [Arcade du couchant](maquettes/E-arcade.png) | `keypad` | Pavé des treize numéros et touche d’index. |
| `estampes` | [Estampes du levant](maquettes/F-estampes.png) | `fan` | Éventail de cartes, flèches et index « Voir les 13 ». |
| `rosace` | [Rosace des marées](maquettes/G-rosace.png) | `rosette` | Couronne de treize pétales autour du vitrail du Lieu choisi. |
| `pop` | [Pop des titans](maquettes/H-pop.png) | `comic` | Cinq planches de deux ou trois cases. Le compteur ouvre l'index. |
| `brume` | [Ligne de brume](maquettes/I-brume.png) | `rail` | Réglette verticale numérotée, index et fiche photo fixe. |

## Navigation par disposition

- **Archipel.** La carte propose cinq secteurs ordonnés (1–3, 4–6, 7–9, 10–11, 12–13). « Tous les lieux » ouvre l'index complet. Le choix d'une entrée centre son secteur et active son repère. Une illustration par secteur suffit. Conserver des positions fixes par identifiant de Lieu dans chaque secteur, contrôlées par la disposition. En l'absence de décor, poser les repères sur fond uni. Les distances et les ponts sont décoratifs.
- **Arcade.** De gauche à droite, touches 01–07 puis 08–13 et index. Passer automatiquement à davantage de rangées si la largeur ne permet pas de garder 48 px par touche et 8 px d'écart. Conserver l'ordre numérique. Une touche verrouillée reste consultable et explique le seuil, sans autoriser la pose.
- **Estampes.** Flèches ou cartes voisines pour feuilleter un Lieu à la fois. Masquer le voisin absent et désactiver la flèche correspondante aux extrémités 1 et 13. Le balayage est facultatif. « Voir les 13 » propose un accès direct. Ces cartes représentent le plateau et restent distinctes de la main secrète.

- **Rosace.** Placer L1 à midi, puis L2 à L13 à intervalles égaux dans le sens horaire. Ne pas faire tourner la roue après un choix. Garder la navigation clavier en ordre numérique. Toucher le vitrail central ouvre l'index des treize Lieux. Si le diamètre disponible ne permet plus treize cibles de 48 px séparées de 8 px, conserver une rosace décorative et afficher directement l'index tactile sous le vitrail.
- **Pop.** Les planches regroupent 1–3, 4–6, 7–9, 10–11 et 12–13. Sur la planche courante, agrandir le Lieu consulté en bas et placer les autres numéros en haut, dans l'ordre. Utiliser toute la largeur pour une case supérieure isolée. Les flèches changent de planche et affichent son premier Lieu. Les désactiver aux extrémités. Toucher « Planche n / 5 » ouvre l'index. Une case simplement consultée n'est jamais une pose confirmée.
- **Brume.** La réglette de gauche défile indépendamment de la fiche. Toucher un numéro fait apparaître sa photographie et ses données. Le défilement seul ne change pas la sélection. Centrer le numéro consulté dans la plage visible sans dépasser 1 ou 13. Le bouton de grille au sommet ouvre l'index. Si la colonne de détail devient trop étroite, placer la photo et la fiche sous le sélecteur compact du Lieu, qui ouvre le même index.

Dans toutes les vues, consulter un autre Lieu conserve le Prêtre choisi et ne valide aucune action. Une nouvelle fenêtre de Résolution recentre le Lieu actif. Garder les gestes tactiles facultatifs et les commandes explicites.

## Choisir et changer d'avis

- **Accueil → Apparence.** Proposer un thème par défaut pour cet appareil. Montrer les vignettes dans la même situation publique du Port, avec nom, description de la navigation et coche sur le choix actuel. À la première visite, proposer tous les thèmes découverts sans imposer de décision. En l'absence de préférence, utiliser la grille Obsidienne qui montre toute la cité.
- **Configuration locale.** Chaque ligne humaine propose « Thème de l'appareil » ou un thème précis. Les réglages suivent la personne lors d'une réorganisation des sièges. Une fois la partie démarrée, les sièges restent fixes. Une IA ne possède aucun réglage visuel.
- **En cours de partie → Menu → Mon thème.** « Aperçu » utilise la scène d'exemple, hors session. « Appliquer » change uniquement la préférence de la personne concernée. « Annuler » la laisse intacte. « Thème de l'appareil » supprime la personnalisation. Ne modifier le défaut de l'appareil que sur demande explicite dans Apparence.
- **Même décideur.** Si Mercure a sélectionné son Prêtre 2 puis le Port, passer de la grille à la constellation centre la scène sur L9. Le coût, la sélection, la confirmation en attente, le panneau ouvert et la révision restent identiques. Replacer le focus sur le même contrôle logique. Ne rien soumettre. Si une nouvelle décision arrive pendant l'aperçu, fermer celui-ci et respecter la nouvelle projection.
- **Téléphone partagé.** Au changement d'humain, retirer toutes les données privées et la sélection locale de l'ancien écran avant de montrer le rideau. Celui-ci utilise le défaut de l'appareil, indique le prochain nom et propose « Mon thème ». À la confirmation d'identité seulement, appliquer le thème du nouveau siège et afficher sa projection. Répéter pour un don imposé, même en dehors de son tour. En revenant au premier siège, restaurer sa décision engagée depuis le moteur. Ne jamais restituer une ancienne vue privée depuis le thème.
- **Solo et IA.** Conserver l'affichage du dernier humain confirmé pendant les décisions automatiques. Si aucun humain n'a encore confirmé, utiliser le défaut de l'appareil et une vue publique. Ne pas changer de thème pour une passe automatique.
- **En ligne.** Chaque client conserve son propre affichage pendant toute la partie, y compris quand un autre joueur décide. L'hôte ne fixe aucun thème à la salle. Un changement d'apparence ne modifie ni les confirmations du salon ni le trafic de jeu. Voir [Colyseus](multiplayer.md).

## Préférences locales proposées

| Portée | Clé de stockage local | Contenu |
|---|---|---|
| Appareil | `rune.ui.v1.defaultTheme` | Identifiant du thème par défaut. |
| Partie locale, y compris solo | `rune.ui.v1.local.<saveId>.<seat>` | Choix explicite du siège humain dans cette sauvegarde. |
| Joueur en ligne sur cet appareil | `rune.ui.v1.online.theme` | Préférence du client local, conservée entre salles et reconnexions. |

Ordre de résolution — choix explicite valide, sinon défaut valide, sinon Obsidienne. L'identifiant de sauvegarde est local, indépendant de la seed. Une nouvelle partie locale repart du défaut de l'appareil. Supprimer les préférences associées quand la sauvegarde est supprimée. Sans compte, aucune synchronisation entre appareils. Si le stockage est indisponible, garder les choix en mémoire et signaler qu'ils seront oubliés à la fermeture. Une valeur inconnue ou obsolète n'empêche jamais la reprise.

Aucune clé de thème dans la configuration du moteur, son état, ses actions, ses événements, les entrées de l'IA, les journaux de replay ou les messages réseau. Une sauvegarde antérieure sans préférence reste valide. La simulation ne charge aucune ressource visuelle.

## Un seul contrôleur, plusieurs présentations

Le contrôleur de partie conserve l'acteur, la projection autorisée, la décision en cours et les sélections par identifiants. Il transforme les options du moteur en un modèle de vue commun. Le thème reçoit uniquement les données déjà filtrées nécessaires à l'affichage et les mêmes commandes du contrôleur. Aucun accès aux mains brutes, aux piles cachées ou à la génération d'actions.

- Partager les panneaux, le bandeau des joueurs, le rideau, la main, la barre d'actions, les effets de carte et les confirmations. Seule la disposition du plateau organise différemment les Lieux. Un clic sur L9 désigne toujours le même identifiant dans toutes les vues.
- Partager tous les libellés, montants, icônes fonctionnelles avec leur sens, signes des joueurs, motifs de blocage et annonces accessibles. Appliquer les contraintes de [l'interface](ui-spec.md) dans chaque disposition. L'art peut changer, la disponibilité d'une action et l'accès à une information restent identiques.
- Résoudre le thème au niveau de la vue Svelte, dans un contexte propre à la session. Dériver les variables CSS de la préférence, les appliquer à la racine de l'interface et aux panneaux. Conserver le contrôleur au-dessus du composant de plateau remplaçable. Ne pas recréer une partie, ses abonnements ou ses minuteries lors d'une bascule.
- Rendre les ressources facultatives. Charger les vignettes du sélecteur, puis uniquement les illustrations du thème actif utiles à la vue. Si un fichier manque, afficher le pictogramme commun et le libellé. Utiliser une police système de secours. Une image lente du thème précédent ne doit jamais recouvrir le nouveau thème ou le rideau.

## Ajouter un thème au jalon 5

Le répertoire `src/lib/ui/themes/` contient le schéma, le registre, les préférences et un sous-dossier `packs/<id>/` par thème. Garder les dispositions réutilisables dans `src/lib/ui/layouts/`. Découvrir automatiquement les fichiers `packs/*/theme.json` à la construction via le mécanisme de découverte de Vite. Déduire la liste de choix des manifestes validés, triée par ordre puis identifiant. Aucune liste de thèmes à maintenir dans le menu, les composants ou le moteur.

| Champ du manifeste | Contrat |
|---|---|
| `id`, `name`, `description`, `order` | Identifiant ASCII stable en minuscules avec chiffres et tirets, identique au dossier et unique. Nom et résumé en français, ordre entier. Les lettres A à I sont des repères de maquette. |
| `layout` | Identifiant d'une disposition existante. Les neuf premières sont décrites en tête du document. |
| `scheme` | La valeur `light` applique le papier et les encres aux contrôles. Le défaut est sombre. |
| `sharedArt` | La valeur `true` permet aux vues communes de réutiliser les illustrations de référence. Le plan du Registre et ses extraits utilisent la planche de la cité. |
| `preview` | Chemin relatif vers une vignette publique de la scène du Port. |
| `colors` | Valeurs hexadécimales pour fond, surface, texte, texte secondaire, accent, cible, texte sur cible, bordure de contrôle et focus. Hériter des signes distinctifs des joueurs. |
| `fonts` | Familles titre et texte, replis système obligatoires. Pour une police locale supplémentaire, inclure fichiers et licence. |
| `art` | Dictionnaire facultatif de chemins relatifs par numéro de Lieu 1–13. Tout numéro absent utilise le pictogramme commun. |
| `sectors` | Pour la carte, illustrations facultatives indexées par le premier Lieu du secteur (1, 4, 7, 10, 12). Elles ne contiennent ni numéro, ni Prêtre, ni donnée de partie. |

**Exemple de thème supplémentaire.** Pour un « Jardin de jade » en grille, copier le dossier Obsidienne dans `packs/jade/`, modifier l'identifiant, le nom, le résumé, l'ordre, la palette et la vignette. Conserver `grid`. Remplacer les illustrations souhaitées et supprimer les références inutiles. Le sélecteur doit le découvrir à la prochaine construction, sans autre modification. Ce thème fictif sert de cas de test uniquement.

Pour une navigation inédite, créer une disposition réutilisable séparée qui consomme le même modèle de vue et l'enregistrer une fois dans le registre des dispositions. Tout thème pourra ensuite y faire référence. Refuser à la validation un identifiant en double, un champ requis absent, un chemin hors du dossier, une disposition inconnue ou une palette illisible. Exécuter les [tests TH](test-cases.md) sur tous les thèmes découverts. Les deux premières dispositions disponibles sont la grille Obsidienne et le Registre avec carte et liste. Les deux utilisent le même sélecteur.
