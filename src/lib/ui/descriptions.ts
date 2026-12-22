// Texte des fiches de prototype-1, d’après docs/rules.md.
export const abilities: Record<
  string,
  { name: string; cost: string; text: string }
> = {
  O1: {
    name: "Rite d'initiation",
    cost: 'Rendre à la réserve un Prêtre ordinaire disponible de force 2 ou plus',
    text: 'Gagner 1 Fidèle par Prêtre sur ce lieu, y compris les Patriarches et les Prêtres adverses.',
  },
  O2: {
    name: 'Drain de vie',
    cost: '1 Fidèle',
    text: 'Choisir un de ses Prêtres ordinaires sur ce lieu. Augmenter sa force de 2 (maximum 5), le reprendre immédiatement parmi ses Prêtres disponibles et gagner 2 pièces.',
  },
  S1: {
    name: 'Rituel des Abysses',
    cost: 'Rendre à la réserve un Prêtre ordinaire disponible',
    text: 'Ajouter sa force à celle d’un de ses Prêtres ordinaires sur ce lieu, sans dépasser 5. Le Prêtre renforcé reste sur place.',
  },
  S2: {
    name: 'Sanctification',
    cost: '5 Fidèles et tous ses Prêtres ordinaires disponibles',
    text: 'Rendre ces Prêtres à la réserve, puis construire un Autel sur ce lieu. Le Patriarche reste disponible s’il l’était. Le pouvoir fonctionne aussi sans Prêtre à rendre.',
  },
  E1: {
    name: 'Ode à la convoitise',
    cost: '6 Pièces',
    text: 'Choisir un de ses Prêtres ordinaires de force 1 à 4 sur ce lieu. Augmenter sa force de 1 et le déplacer au lieu du numéro suivant.',
  },
  E2: {
    name: 'Ode à la supercherie',
    cost: 'Défausser 1 carte et payer 2 Pièces',
    text: 'Révéler l’Intrigue du dessus, gagner en pièces sa valeur de vente et la replacer sous la pile sans la jouer.',
  },
  U1: {
    name: 'Calice de clarté',
    cost: 'Défausser 2 cartes',
    text: 'Gagner 1 Fidèle. La plus faible influence gagne ce lieu. En cas d’égalité, la puissance divine la plus faible passe devant. Une mise reste prioritaire.',
  },
  U2: {
    name: 'Mystère des vertus',
    cost: '7 Pièces',
    text: 'Piocher 1 Miracle par Prêtre sur ce lieu, y compris les Patriarches et les Prêtres adverses.',
  },
  F1: {
    name: 'Voie de la loyauté',
    cost: '2 Fidèles',
    text: 'Piocher 3 Miracles en commençant par la carte du dessous de la pile.',
  },
  F2: {
    name: 'Chemin de la tentation',
    cost: 'Défausser 2 cartes',
    text: 'Prendre gratuitement un Privilège visible au Palais. Son prix ne doit pas dépasser le nombre de pièces du joueur.',
  },
  MARS1: {
    name: 'Duplicité',
    cost: 'Défausser 1 carte et payer 3 Pièces',
    text: 'Jouer une autre carte de sa main portant un sceau noir, même si sa divinité est en Lumière.',
  },
  MARS2: {
    name: 'Incarnation',
    cost: 'Immobiliser un Prêtre disponible de force 3 ou plus jusqu’à la fin du tour',
    text: 'Le Patriarche peut servir au rituel. Ensuite, rendre à la réserve 3 autres Prêtres ordinaires disponibles, ou tous ceux qui restent s’il y en a moins de 3. Le Patriarche ne peut pas être rendu. Prendre dans la réserve un Prêtre de force 5 et le poser sur ce lieu.',
  },
  N1: {
    name: "Ordination d'un prêtre",
    cost: '1 à 5 Fidèles',
    text: 'Prendre dans la réserve un Prêtre de force égale au nombre de Fidèles payés et le poser sur ce lieu.',
  },
  N2: {
    name: 'Veuve noire',
    cost: 'Immobiliser un Prêtre disponible de force 3 exactement jusqu’à la fin du tour',
    text: 'Le Patriarche peut servir au rituel. Déplacer un de ses Prêtres de ce lieu vers le lieu du numéro suivant et gagner 1 pièce.',
  },
  PSE1: {
    name: 'Triomphe de la science',
    cost: 'Immobiliser un Prêtre disponible de force 4 ou plus jusqu’à la fin du tour',
    text: 'Le Patriarche peut servir au rituel. Gagner 1 Fidèle si aucun Prêtre adverse ne se trouve sur ce lieu. Un Autel adverse seul ne bloque pas ce gain.',
  },
  PSE2: {
    name: 'Politique de la terreur',
    cost: '2 Fidèles',
    text: 'Jouer une Intrigue de sa main, puis piocher 1 Intrigue et gagner 3 pièces.',
  },
  O3: {
    name: 'Momification',
    cost: 'Rendre à la réserve un Prêtre ordinaire disponible de force 1',
    text: 'Chaque divinité en Lumière perd 1 Foule si elle en possède une. Le joueur qui active ce pouvoir pioche 1 Miracle.',
  },
  O4: {
    name: 'Résurrection des justes',
    cost: '2 Fidèles',
    text: 'Compter ses Prêtres disponibles, Patriarche compris. Recevoir de la réserve un Prêtre ordinaire de cette force, immédiatement disponible. Si ce Prêtre manque, les 2 Fidèles sont quand même dépensés.',
  },
  S3: {
    name: 'Le Réveil',
    cost: 'Défausser 2 cartes',
    text: 'Gagner 2 Fidèles. Tous les joueurs ayant au moins 7 pièces, y compris celui qui joue ce pouvoir, rendent chacun 7 pièces à la banque.',
  },
  S4: {
    name: "Volonté de l'Ancien",
    cost: '5 Fidèles',
    text: 'Chaque adversaire en Lumière perd 1 Foule s’il en a une et donne au joueur actif une carte de son choix s’il le peut.',
  },
  E3: {
    name: 'Raid',
    cost: '2 Fidèles',
    text: 'Chaque adversaire en Lumière donne 7 pièces au joueur actif, ou toutes ses pièces s’il en possède moins de 7.',
  },
  E4: {
    name: 'Saccage',
    cost: '15 Pièces',
    text: 'Gagner 1 Foule et piocher 2 Miracles.',
  },
  U3: {
    name: 'Mystère des vices',
    cost: 'Rendre à la réserve un Prêtre ordinaire disponible',
    text: 'Piocher autant d’Intrigues que la force du Prêtre rendu.',
  },
  U4: {
    name: 'Calice de la folie',
    cost: 'Défausser 9 cartes',
    text: 'Gagner 2 Foules et détruire tous les Autels de ce lieu, y compris les siens.',
  },
  F3: {
    name: "Chemin de l'Iniquité",
    cost: 'Rendre à la réserve un Prêtre ordinaire disponible de force 1 à 4',
    text: 'Révéler les 3 premières Intrigues une à une. Jouer chacune si possible, puis la remettre sous la pile. Une carte injouable ne donne aucun bonus.',
  },
  F4: {
    name: 'Voie du triomphe',
    cost: 'Immobiliser son Patriarche disponible de force 16 ou plus jusqu’à la fin du tour',
    text: 'Prendre dans la réserve un Prêtre de force 5, le poser sur ce lieu et gagner 1 Foule.',
  },
  MARS3: {
    name: 'Attaque des dragons',
    cost: 'Défausser 3 cartes',
    text: 'Chaque culte présent sur ce lieu, y compris celui de Tiamat s’il est présent, perd 1 Foule s’il en possède une.',
  },
  MARS4: {
    name: 'Moisson du chaos',
    cost: 'Immobiliser un Prêtre disponible de force 5 exactement jusqu’à la fin du tour',
    text: 'Le Patriarche peut servir au rituel. Jouer un Miracle de sa main puis piocher 2 Miracles.',
  },
  N3: {
    name: "Étreinte de l'araignée",
    cost: '2 Pièces et défausser 2 cartes',
    text: 'Choisir au moins 4 de ses Prêtres disponibles, éventuellement tous, et les poser ensemble sur ce lieu.',
  },
  N4: {
    name: 'Touché par la déesse',
    cost: 'Rendre à la réserve un Prêtre ordinaire disponible de force 3 ou plus',
    text: 'Gagner 3 pièces. Piocher dans l’ordre 1 Intrigue, 1 Miracle et 1 Privilège du dessus de leurs piles. Poser gratuitement ce Privilège.',
  },
  PSE3: {
    name: 'Démystification',
    cost: 'Immobiliser son Patriarche disponible de force 15 ou plus jusqu’à la fin du tour',
    text: 'Chaque adversaire en Lumière donne au joueur actif une carte de son choix s’il le peut.',
  },
  PSE4: {
    name: 'Nihilisme',
    cost: 'Défausser 3 cartes',
    text: 'Construire son Autel sur ce lieu uniquement si aucun Autel, même le sien, ne s’y trouve.',
  },
};
export const effects: Record<string, string> = {
  L1: 'Piocher 1 Miracle du dessus.',
  L2: "Miser de 3 à 13 Pièces sur un Prêtre à soi ici et l'envoyer au numéro payé.",
  L3: '+1 Fidèle.',
  L4: 'Prendre la Suprématie à la réserve ou au détenteur. Bonus immédiat.',
  L5: 'Recevoir un Prêtre de force 1 ou renforcer un Prêtre ordinaire de 1.',
  L6: '+6 Pièces.',
  L7: 'Payer 5 Pièces et transformer un de ses Prêtres ordinaires en Autel sur un lieu au choix.',
  L8: 'Renforcer un Prêtre ordinaire de 2 pour 5 Pièces ou +4 pour 11.',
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
