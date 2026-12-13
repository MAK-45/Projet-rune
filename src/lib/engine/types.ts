export type Rune =
  | 'Orcus'
  | 'Saturne'
  | 'Mercure'
  | 'Uranus'
  | 'Fortuna'
  | 'Mars'
  | 'Minerve'
  | 'Poseidon';
export type Place = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
export type Family = 'miracle' | 'intrigue' | 'privilege';
export type CardId = string;

export type Location = {
  name: string;
  minFollowers: number;
  minCrowds: number | null;
  alms: number;
};

export type Copy = 'a' | 'b' | 'c' | 'd';
export type MiracleEffect = 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6' | 'M7';
export type IntrigueEffect = `I${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11}`;

type SecretCard = { id: CardId; name: string; sealed: boolean };
export type Miracle = SecretCard & { family: 'miracle' } & (
    | { effect: 'M3'; boost: number; provisional: true }
    | { effect: 'M7'; followers: number; coins: number; provisional: true }
    | { effect: Exclude<MiracleEffect, 'M3' | 'M7'> }
  );
export type Intrigue = SecretCard & {
  family: 'intrigue';
  effect: IntrigueEffect;
  sale: number;
};

export type Privilege = {
  id: CardId;
  family: 'privilege';
  name: string;
  price: number;
  bonus: number;
  provisional: ('price' | 'bonus' | 'places')[];
} & (
  | { effect: 'P1' | 'P3'; place: Place }
  | { effect: 'P2'; rank: 4 | 5 | 6 }
  | { effect: 'P4'; places: Place[] }
  | { effect: 'P5' | 'P6' | 'P7' }
);
