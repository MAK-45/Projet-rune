# CULTE

[Ouvrir le jeu sur GitHub Pages](https://mak-45.github.io/Projet-rune/)

Le jeu local reste accessible via **Jouer sur cet appareil**. Le jeu en ligne utilise un serveur Colyseus séparé. Le navigateur demande l’adresse du serveur si le site a été compilé sans adresse par défaut.

## Jouer en ligne

1. L’administrateur entre son mot de passe pour ouvrir le salon. Il joue aussi à la table. Le pseudo est facultatif.
2. Les autres personnes entrent le mot de passe joueur. Sans code, elles rejoignent le salon disponible. **Copier le lien** permet d’inviter quelqu’un dans un salon précis. Si le site demande l’adresse du serveur, communiquez-la séparément.
3. Chaque personne choisit une divinité et une couleur, puis confirme. L’administrateur peut réordonner les sièges, retirer un participant et ajouter des IA. La table accueille 2 à 5 participants. Toute modification de la table annule les confirmations.
4. L’administrateur lance la partie. Le menu **Gérer** permet de suspendre la partie, de la reprendre ou de revenir au salon. Un départ volontaire pendant le jeu interrompt la partie. Après une coupure, le même onglet dispose de 120 secondes pour reprendre son siège.

## Développement

Utiliser Node.js 24 et lancer `npm ci`. Dans un fichier `.env` local, définir deux mots de passe distincts pour `ADMIN_PASSWORD` et `PLAYER_PASSWORD`. Garder ces valeurs hors du dépôt et du site statique. Ces mots de passe partagés conviennent à une table de confiance. Pour une partie accessible sur Internet, utiliser des valeurs difficiles à deviner.

Dans deux terminaux, lancer `npm run server` puis `npm run dev`. Le serveur écoute par défaut sur le port 2567. Le client de développement utilise `ws://localhost:2567`. Pour joindre une autre instance, définir `VITE_COLYSEUS_URL` avant de lancer Vite.

Les contrôles utilisent `npm run check`, `npm run lint`, `npm test` et `npm run build`. Les [tests réseau](tests/net/room.test.ts) ouvrent des sockets sur l’interface de boucle locale et nécessitent une autorisation réseau locale.

## Hébergement

### Serveur Colyseus

Le fichier [render.yaml](render.yaml) décrit un service web Node sur Render. Dans le tableau de bord Render, créer un **Blueprint** depuis la branche `new_3` de ce dépôt et renseigner les deux variables secrètes. Un autre hébergeur Node compatible WebSocket convient également. Utiliser une seule instance, `npm ci --include=dev` pour installer, `npm run server` pour démarrer et `GET /health` pour vérifier que le serveur répond `ok`.

La formule gratuite de Render peut mettre en veille le service et effacer le disque local au redémarrage. Le premier accès peut nécessiter un nouvel essai. Les archives privées vont dans `ROOMS_DIR` (par défaut `artifacts/rooms/`). Ne pas exposer ce dossier sur le Web. Les sessions Colyseus restent en mémoire et une relance du processus interrompt les parties en cours.

### GitHub Pages

Le site utilise la racine de la branche `gh-pages`. Pour publier la version sans champ d’adresse, définir `VITE_COLYSEUS_URL` avec le domaine sécurisé fourni par l’hébergeur et le préfixe `wss://`. Depuis `new_3`, exécuter la commande suivante avec cette variable dans l’environnement.

```sh
BASE_PATH=/Projet-rune npm run build
```

Publier uniquement le **contenu** de `build/`, y compris `.nojekyll`, à la racine de `gh-pages`. Le fichier [docs/CULTE.html](docs/CULTE.html) reste la version autonome locale historique.

Voir le [protocole multijoueur](docs/multiplayer.md) et les [règles](docs/rules.md).
