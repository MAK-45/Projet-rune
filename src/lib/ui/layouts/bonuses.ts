import Priest from '@lucide/svelte/icons/user-round';
import Coins from '@lucide/svelte/icons/coins';
import Crowd from '@lucide/svelte/icons/users-round';
import Crown from '@lucide/svelte/icons/crown';
import Altar from '@lucide/svelte/icons/landmark';
import Spark from '@lucide/svelte/icons/sparkle';
import Cards from '@lucide/svelte/icons/gallery-vertical-end';
import Arrow from '@lucide/svelte/icons/arrow-right';

export const bonuses = {
  1: [Cards, 'Piocher 1 Miracle'],
  2: [Arrow, 'Déplacer un Prêtre'],
  3: [Priest, '+1 Fidèle'],
  4: [Crown, 'Suprématie'],
  5: [Priest, 'Recruter ou améliorer'],
  6: [Coins, '+6 Pièces'],
  7: [Altar, 'Construire un Autel'],
  8: [Spark, 'Améliorer un Prêtre'],
  9: [Crowd, 'Recruter des Fidèles'],
  10: [Cards, 'Choisir 1 Privilège'],
  11: [Cards, 'Choisir 1 Intrigue'],
  12: [Crowd, '+1 Foule'],
  13: [Spark, 'Invocation'],
} as const;
