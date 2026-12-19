// Texte des fiches de prototype-1, d’après docs/rules.md.
export const abilities: Record<
  string,
  { name: string; cost: string; text: string }
> = {
  O1: {
    name: "Rite d'initiation",
    cost: 'Sacrifier un jeton ≥ 2',
    text: 'Gagner autant de Fidèles que de Prêtres présents, toutes couleurs.',
  },
  O2: {
    name: 'Drain de vie',
    cost: '1 Fidèle',
    text: 'Améliorer de 2 son jeton ici, le reprendre disponible, +2 Pièces.',
  },
  S1: {
    name: 'Rituel des Abysses',
    cost: 'Sacrifier un jeton',
    text: "Ajouter sa valeur à un de ses jetons ici, qui reste ici. C'est un sacrifice malgré le nom.",
  },
  S2: {
    name: 'Sanctification',
    cost: '5 Fidèles et tous ses jetons disponibles, même zéro',
    text: 'Construire son Autel ici.',
  },
  E1: {
    name: 'Ode à la convoitise',
    cost: '6 Pièces',
    text: 'Améliorer de 1 son jeton ici de valeur < 5 et le déplacer au numéro suivant.',
  },
  E2: {
    name: 'Ode à la supercherie',
    cost: 'Défausser 1 carte et payer 2 Pièces',
    text: 'Révéler la première Intrigue, gagner sa valeur de vente, la mettre dessous sans la jouer.',
  },
  U1: {
    name: 'Calice de clarté',
    cost: 'Défausser 2 cartes',
    text: '+1 Fidèle et inverser le classement ici (plus faible Influence, puis plus faible PD). Le gain reste même face à une mise.',
  },
  U2: {
    name: 'Mystère des vertus',
    cost: '7 Pièces',
    text: 'Piocher autant de Miracles que de Prêtres présents, toutes couleurs.',
  },
  F1: {
    name: 'Voie de la loyauté',
    cost: '2 Fidèles',
    text: "Piocher 3 Miracles du dessous, dernier d'abord.",
  },
  F2: {
    name: 'Chemin de la tentation',
    cost: 'Défausser 2 cartes',
    text: 'Prendre gratuitement un Privilège visible de prix ≤ ses Pièces.',
  },
  MARS1: {
    name: 'Duplicité',
    cost: 'Défausser 1 carte et payer 3 Pièces',
    text: 'Jouer une autre carte de main à sceau noir, même en Lumière.',
  },
  MARS2: {
    name: 'Incarnation',
    cost: 'Rituel ≥ 3',
    text: 'Rendre 3 jetons (ou tous s’il en reste moins) disponibles restants, puis prendre un 5 de réserve et le poser ici.',
  },
  N1: {
    name: "Ordination d'un prêtre",
    cost: '1 à 5 Fidèles',
    text: 'Prendre un jeton de même valeur que le paiement et le poser ici.',
  },
  N2: {
    name: 'Veuve noire',
    cost: 'Rituel exactement 3',
    text: "Déplacer un de ses Prêtres d'ici au numéro suivant, +1 Pièce.",
  },
  PSE1: {
    name: 'Triomphe de la science',
    cost: 'Rituel ≥ 4',
    text: '+1 Fidèle uniquement si aucun Prêtre adverse ici. Autel adverse admis.',
  },
  PSE2: {
    name: 'Politique de la terreur',
    cost: '2 Fidèles',
    text: 'Jouer une Intrigue de sa main puis piocher 1 Intrigue et gagner 3 Pièces.',
  },
  O3: {
    name: 'Momification',
    cost: 'Sacrifier un jeton 1',
    text: 'Chaque divinité Lumière perd 1 Foule si possible. Piocher 1 Miracle.',
  },
  O4: {
    name: 'Résurrection des justes',
    cost: '2 Fidèles',
    text: 'Gagner disponible un jeton valant le nombre de ses Prêtres disponibles avant le gain, Patriarche inclus. Le paiement reste dû si le jeton manque.',
  },
  S3: {
    name: 'Le Réveil',
    cost: 'Défausser 2 cartes',
    text: '+2 Fidèles. Chaque joueur, auteur inclus, ayant ≥ 7 Pièces en rend exactement 7.',
  },
  S4: {
    name: "Volonté de l'Ancien",
    cost: '5 Fidèles',
    text: 'Chaque adversaire Lumière perd 1 Foule et donne une carte de son choix si possible.',
  },
  E3: {
    name: 'Raid',
    cost: '2 Fidèles',
    text: "Chaque adversaire Lumière donne à l'auteur jusqu'à 7 Pièces.",
  },
  E4: {
    name: 'Saccage',
    cost: '15 Pièces',
    text: '+1 Foule et piocher 2 Miracles.',
  },
  U3: {
    name: 'Mystère des vices',
    cost: 'Sacrifier un jeton',
    text: "Piocher autant d'Intrigues que sa valeur.",
  },
  U4: {
    name: 'Calice de la folie',
    cost: 'Défausser 9 cartes',
    text: '+2 Foules et détruire tous les Autels ici, y compris les siens.',
  },
  F3: {
    name: "Chemin de l'Iniquité",
    cost: 'Sacrifier un jeton ≤ 4',
    text: 'Révéler puis jouer une à une les 3 premières Intrigues. Sous la pile après chacune, même si elle est injouable et ne donne alors aucun bonus.',
  },
  F4: {
    name: 'Voie du triomphe',
    cost: 'Rituel Patriarche ≥ 16',
    text: 'Poser un 5 de réserve ici et gagner 1 Foule.',
  },
  MARS3: {
    name: 'Attaque des dragons',
    cost: 'Défausser 3 cartes',
    text: 'Chaque divinité présente, Tiamat comprise, perd 1 Foule si possible.',
  },
  MARS4: {
    name: 'Moisson du chaos',
    cost: 'Rituel exactement 5',
    text: 'Jouer un Miracle de main puis en piocher 2.',
  },
  N3: {
    name: "Étreinte de l'araignée",
    cost: '2 Pièces et défausser 2 cartes',
    text: 'Poser ici un sous-ensemble choisi de 4 à tous ses Prêtres disponibles.',
  },
  N4: {
    name: 'Touché par la déesse',
    cost: 'Sacrifier un jeton ≥ 3',
    text: '+3 Pièces, piocher en ordre Intrigue, Miracle puis Privilège du dessus, poser ce dernier gratuitement.',
  },
  PSE3: {
    name: 'Démystification',
    cost: 'Rituel Patriarche ≥ 15',
    text: 'Chaque adversaire Lumière donne une carte de son choix si possible.',
  },
  PSE4: {
    name: 'Nihilisme',
    cost: 'Défausser 3 cartes',
    text: "Construire ici son Autel uniquement si aucun Autel, même adverse, n'y existe.",
  },
};
export const effects: Record<string, string> = {
  L1: 'Piocher 1 Miracle du dessus.',
  L2: "Miser de 3 à 13 Pièces sur un Prêtre à soi ici et l'envoyer au numéro payé.",
  L3: '+1 Fidèle.',
  L4: 'Prendre la Suprématie à la réserve ou au détenteur. Bonus immédiat.',
  L5: 'Recevoir un jeton 1 disponible ou améliorer un jeton de +1.',
  L6: '+6 Pièces.',
  L7: 'Payer 5 Pièces et retourner un de ses jetons sur un Lieu au choix.',
  L8: 'Améliorer un jeton de +2 pour 5 Pièces ou +4 pour 11.',
  L9: '+2 Fidèles pour 5 Pièces ou +4 pour 11.',
  L10: 'Prendre gratuitement un Privilège visible, sans remplacement immédiat.',
  L11: "Tirer 2 Intrigues du dessus en privé, en garder 1 et reposer l'autre au sommet.",
  L12: 'Sacrifier 2 Fidèles pour 1 Foule.',
  L13: 'Si Influence au décompte ≥ PD actuelle, accomplir une Invocation. Sinon échec.',
  M1: 'Un de ses Prêtres disponibles rejoint le Lieu si le seuil de Fidèles est atteint.',
  M2: 'Un de ses Prêtres sur place rejoint un numéro strictement supérieur accessible avec ses Fidèles.',
  M3: 'Un de ses jetons présents gagne temporairement le X imprimé (2–7), sans échange.',
  M4: 'Reprendre disponible un de ses Prêtres présents et gagner 7 Pièces.',
  M5: 'Rendre 3 Fidèles et retourner un de ses jetons sur place.',
  M6: 'Rendre 4 Fidèles et prendre 1 Foule.',
  M7: 'Choisir le gain imprimé en Fidèles (1–2) ou en Pièces (4–7).',
  I1: "Prendre la moitié supérieure des Pièces du plus riche unique. Si c'est soi, aucun transfert.",
  I2: 'Tous les jetons sur place perdent 2, minimum 1. Échange collectif obligatoire, même pour ses propres jetons. Aucun changement de Patriarche.',
  I3: 'La plus grande main unique perd 1 Foule, un Autel de son choix sur le plateau et 2 Fidèles, dans la limite de ses possessions.',
  I4: "Chaque divinité présente perd jusqu'à 2 Fidèles.",
  I5: 'Chaque divinité présente perd 1 Foule si possible.',
  I6: "Chaque adversaire avec Influence ≥ 1 ici donne une carte de sa main à l'auteur s'il en a.",
  I7: "Prendre un Privilège choisi chez le Patriarche le plus fort de toute la partie. Si c'est soi, aucun transfert.",
  I8: "Détruire tous les Autels ici s'il y en a et qu'aucun ne subsiste à un numéro supérieur.",
  I9: 'Choisir un porteur ici, prendre sa mise et le renvoyer disponible à son propriétaire.',
  I10: "Bloquer effets, Communautés et Aumônes ici. L'ordre des actions continue.",
  I11: "Renvoyer tous les Prêtres ici, Patriarches compris. Conserver les Autels. L'auteur remporte le Lieu même absent.",
};
