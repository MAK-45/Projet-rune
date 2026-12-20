# CULTE · Thèmes par joueur

Chaque humain choisit son thème parmi trois présentations de la même partie.

| Identifiant stable | Nom affiché | Disposition du plateau | Accès aux treize Lieux |
|---|---|---|---|
| `obsidienne` | [Tablettes d'obsidienne](maquettes/A-obsidienne.png) | `grid` | Grille numérotée, détail sous la grille, Faille sur toute la largeur. |
| `registre` | [Registre de la cité](maquettes/B-registre.png) | `list` | Liste continue des treize lieux, sans plan ni boutons de navigation par groupe. |
| `cite` | [La Cité Éternelle](../static/cite/lieu-4.webp) | `gallery` | Treize tuiles illustrées, présences et effets sur le plateau, cultes et journal à droite sur grand écran. |

## Choisir et changer d'avis

- **Accueil → Apparence.** Proposer un thème par défaut pour cet appareil. Montrer une illustration et le nom de chaque thème. Une coche indique le choix actuel. À la première visite, proposer tous les thèmes découverts sans imposer de décision. Sans préférence, le site s’ouvre sur Obsidienne et le [fichier autonome](CULTE.html) sur Registre.
- **Configuration locale.** Chaque ligne humaine propose « Thème de l'appareil » ou un thème précis. Les réglages suivent la personne lors d'une réorganisation des sièges. Une fois la partie démarrée, les sièges restent fixes. Une IA ne possède aucun réglage visuel.
- **En cours de partie → Menu → Mon thème.** « Appliquer » change uniquement la préférence de la personne concernée. « Annuler » la laisse intacte. « Thème de l'appareil » supprime la personnalisation. Ne modifier le défaut de l'appareil que sur demande explicite dans Apparence.
- **Même décideur.** Changer de thème conserve le lieu consulté. Le coût, la sélection, la confirmation en attente, le panneau ouvert et la révision restent identiques. Replacer le focus sur le même contrôle logique. Ne rien soumettre. Si une nouvelle décision arrive pendant l'aperçu, fermer celui-ci et respecter la nouvelle projection.
- **Téléphone partagé.** Au changement d'humain, retirer toutes les données privées et la sélection locale de l'ancien écran avant de montrer le rideau. Celui-ci utilise le défaut de l'appareil, indique le prochain nom et masque la main. À la confirmation d'identité seulement, appliquer le thème du nouveau siège et afficher sa projection. Répéter pour un don imposé, même en dehors de son tour. En revenant au premier siège, restaurer sa décision engagée depuis le moteur. Ne jamais restituer une ancienne vue privée depuis le thème.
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

## Interactions communes aux dispositions actuelles et futures

Le plateau transmet uniquement le numéro du lieu à `Board`. La pose commence dans `PlaceSheet`, qui filtre les Prêtres autorisés pour ce lieu. Le bandeau peut présenter les réserves sans permettre de présélection. Une pose payante conserve sa confirmation.

Les décisions antérieures de la ronde, les explications des pouvoirs et les fiches de fin de lieu sont gérées en dehors des dispositions. Réutiliser `Contest`, `ResolutionReport` et `ResultCards`. Les thèmes fournissent les couleurs, les illustrations et les portraits. Les [scénarios TH14 et TH15](test-cases.md) parcourent le catalogue.

## Ajouter un thème au jalon 5

Le répertoire `src/lib/ui/themes/` contient le schéma, le registre, les préférences et un sous-dossier `packs/<id>/` par thème. Garder les dispositions réutilisables dans `src/lib/ui/layouts/`. Découvrir automatiquement les fichiers `packs/*/theme.json` à la construction via le mécanisme de découverte de Vite. Déduire la liste de choix des manifestes validés, triée par ordre puis identifiant. Aucune liste de thèmes à maintenir dans le menu, les composants ou le moteur.

| Champ du manifeste | Contrat |
|---|---|
| `id`, `name`, `description`, `order` | Identifiant ASCII stable en minuscules avec chiffres et tirets, identique au dossier et unique. Nom et résumé en français, ordre entier. Les lettres A à I sont des repères de maquette. |
| `layout` | Identifiant d'une disposition existante. Les trois dispositions sont décrites en tête du document. |
| `scheme` | La valeur `light` applique le papier et les encres aux contrôles. Le défaut est sombre. |
| `sharedArt` | La valeur `true` permet aux vues communes de réutiliser les illustrations de référence. Les vignettes du Registre utilisent la planche de la cité. |
| `preview` | Illustration du thème dans son dossier ou dans le répertoire public correspondant. |
| `colors` | Valeurs hexadécimales pour fond, surface, texte, texte secondaire, accent, cible, texte sur cible, bordure de contrôle et focus. Hériter des signes distinctifs des joueurs. |
| `fonts` | Familles titre et texte, replis système obligatoires. Pour une police locale supplémentaire, inclure fichiers et licence. |
| `art` | Dictionnaire facultatif de chemins relatifs par numéro de Lieu 1–13. Tout numéro absent utilise le pictogramme commun. |
| `portraits` | Images facultatives par identifiant de divinité. La Cité Éternelle fournit Anubis, Cthulhu et Arachné. Les cinq autres conservent leur portrait habituel. |
| `sectors` | Pour la carte, illustrations facultatives indexées par le premier Lieu du secteur (1, 4, 7, 10, 12). Elles ne contiennent ni numéro, ni Prêtre, ni donnée de partie. |

**Exemple de thème supplémentaire.** Pour un « Jardin de jade » en grille, copier le dossier Obsidienne dans `packs/jade/`, modifier l'identifiant, le nom, le résumé, l'ordre, la palette et la vignette. Conserver `grid`. Remplacer les illustrations souhaitées et supprimer les références inutiles. Le sélecteur doit le découvrir à la prochaine construction, sans autre modification. Ce thème fictif sert de cas de test uniquement.

Pour une navigation inédite, créer une disposition réutilisable séparée qui consomme le même modèle de vue et l'enregistrer une fois dans le registre des dispositions. Tout thème pourra ensuite y faire référence. Refuser à la validation un identifiant en double, un champ requis absent, un chemin hors du dossier, une disposition inconnue ou une palette illisible. Exécuter les [tests TH](test-cases.md) sur tous les thèmes découverts. La grille, la liste et la galerie utilisent le même sélecteur.
