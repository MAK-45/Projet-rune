import type {
  Copy,
  Intrigue,
  IntrigueEffect,
  Location,
  Miracle,
  MiracleEffect,
  Place,
  Privilege,
  Rune,
} from './types';

const power = {
  Saturne: { light: 21, dark: 23 },
  Mercure: { light: 20, dark: 22 },
  Poseidon: { light: 19, dark: 27 },
  Fortuna: { light: 18, dark: 24 },
  Orcus: { light: 17, dark: 29 },
  Mars: { light: 16, dark: 28 },
  Uranus: { light: 15, dark: 25 },
  Minerve: { light: 14, dark: 26 },
} satisfies Record<Rune, { light: number; dark: number }>;

function location(
  name: string,
  minFollowers: number,
  minCrowds: number | null,
  alms: number,
): Location {
  return { name, minFollowers, minCrowds, alms };
}

const places = {
  1: location('Ruines', 0, 1, 1),
  2: location('Bas-fonds', 0, 1, 1),
  3: location('Taudis', 0, 1, 1),
  4: location('Forum', 2, 2, 2),
  5: location('Temples', 2, 2, 2),
  6: location('Marché', 2, 2, 2),
  7: location('Quartier des artisans', 3, 3, 2),
  8: location('Académie', 3, 3, 2),
  9: location('Port', 3, 3, 2),
  10: location('Palais', 5, null, 3),
  11: location('Quartier noble', 5, null, 3),
  12: location('Caserne', 7, null, 3),
  13: location('Faille des Ténèbres', 7, null, 3),
} satisfies Record<Place, Location>;

const copies: Copy[] = ['a', 'b', 'c', 'd'];

function secret(
  effect: MiracleEffect | IntrigueEffect,
  name: string,
  copy: Copy,
) {
  return { id: effect + copy, name, sealed: copy === 'c' || copy === 'd' };
}

function miracle(effect: MiracleEffect, name: string): Miracle[] {
  return copies.map((copy): Miracle => {
    const card = { ...secret(effect, name, copy), family: 'miracle' as const };
    const high = copy === 'b' || copy === 'd';
    if (effect === 'M3')
      return { ...card, effect, boost: high ? 7 : 2, provisional: true };
    if (effect === 'M7')
      return {
        ...card,
        effect,
        followers: high ? 2 : 1,
        coins: high ? 7 : 4,
        provisional: true,
      };
    return { ...card, effect };
  });
}

function intrigue(
  effect: IntrigueEffect,
  name: string,
  sale: number,
): Intrigue[] {
  return copies.map((copy) => ({
    ...secret(effect, name, copy),
    family: 'intrigue',
    effect,
    sale,
  }));
}

const miracles = [
  ...miracle('M1', 'Poser'),
  ...miracle('M2', 'Déplacer'),
  ...miracle('M3', 'Renforcer'),
  ...miracle('M4', 'Retirer'),
  ...miracle('M5', 'Autel'),
  ...miracle('M6', 'Foule'),
  ...miracle('M7', 'Gain'),
];

const intrigues = [
  ...intrigue('I1', 'Chantage', 5),
  ...intrigue('I2', 'Exorcisme', 11),
  ...intrigue('I3', 'Complot déjoué', 15),
  ...intrigue('I4', 'Massacre', 8),
  ...intrigue('I5', 'Disperser les Fanatiques', 10),
  ...intrigue('I6', 'Larcin', 4),
  ...intrigue('I7', 'Intimidation', 13),
  ...intrigue('I8', 'Vandalisme', 7),
  ...intrigue('I9', 'Traquenard', 9),
  ...intrigue('I10', 'Inquisition', 6),
  ...intrigue('I11', 'Prise de contrôle', 12),
];

// Les champs provisoires correspondent aux † du tableau prototype-1.
function privilege(
  id: string,
  name: string,
  price: number,
  bonus: number,
  ...provisional: Privilege['provisional']
) {
  return { id, name, price, bonus, provisional, family: 'privilege' as const };
}

function personality(place: Place, name: string): Privilege {
  const id = 'P1-' + String(place).padStart(2, '0');
  const card =
    place === 11
      ? privilege(id, name, 14, 2)
      : place === 13
        ? privilege(id, name, 13, 1, 'bonus')
        : privilege(id, name, 12, 1, 'price', 'bonus');
  return { ...card, effect: 'P1', place };
}

function community(place: Place): Privilege {
  const id = 'P3-' + String(place).padStart(2, '0');
  const name = 'Communauté · ' + places[place].name;
  const card =
    place === 1
      ? privilege(id, name, 10, 1, 'bonus')
      : place === 13
        ? privilege(id, name, 13, 1)
        : privilege(id, name, 12, 1, 'price', 'bonus');
  return { ...card, effect: 'P3', place };
}

function extraTithe(id: string, places: Place[]): Privilege {
  return {
    ...privilege(id, 'Dîme', 10, 1, 'price', 'bonus', 'places'),
    effect: 'P4',
    places,
  };
}

const privileges: Privilege[] = [
  personality(7, 'Ménestrel'),
  personality(8, 'Guérisseur'),
  personality(9, 'Amiral'),
  personality(10, 'Mentor'),
  personality(11, 'Inquisiteur'),
  personality(12, 'Général'),
  personality(13, 'Oracle'),
  { ...privilege('P2-04', 'Sauf-conduit', 11, 1), effect: 'P2', rank: 4 },
  {
    ...privilege('P2-05', 'Sauf-conduit', 12, 2, 'price'),
    effect: 'P2',
    rank: 5,
  },
  {
    ...privilege('P2-06', 'Sauf-conduit', 13, 3, 'price', 'bonus'),
    effect: 'P2',
    rank: 6,
  },
  ...([1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const).map(community),
  {
    ...privilege('P4-01', 'Dîme des temples', 9, 2, 'places'),
    effect: 'P4',
    places: [4, 5, 6],
  },
  {
    ...privilege('P4-02', 'Dîme de la Faille', 12, 2, 'price'),
    effect: 'P4',
    places: [12, 13],
  },
  extraTithe('P4-03', [1, 2]),
  extraTithe('P4-04', [2, 3]),
  extraTithe('P4-05', [3, 4]),
  extraTithe('P4-06', [7, 8]),
  extraTithe('P4-07', [9, 10]),
  extraTithe('P4-08', [10, 11]),
  { ...privilege('P5', 'Exilés', 11, 1), effect: 'P5' },
  { ...privilege('P6', 'Noviciats', 12, 2), effect: 'P6' },
  { ...privilege('P7', 'Magus aulique', 13, 2), effect: 'P7' },
];

type Immutable<T> = { readonly [K in keyof T]: Immutable<T[K]> };

function freeze<T extends object>(data: T): Immutable<T> {
  for (const item of Object.values(data)) {
    if (item !== null && typeof item === 'object') freeze(item);
  }
  return Object.freeze(data) as Immutable<T>;
}

const prototype = freeze({
  version: 'prototype-1' as const,
  provisionalPrivilegeDistribution: true,
  placement: { freeCount: 3, followerCost: 1 },
  power,
  places,
  miracles,
  intrigues,
  privileges,
  supremacy: { id: 'SUP', name: 'Suprématie', bonus: 7 },
});

export function getCatalog(version: string) {
  if (version !== prototype.version)
    throw new RangeError(`Catalogue inconnu : ${version}`);
  return prototype;
}
