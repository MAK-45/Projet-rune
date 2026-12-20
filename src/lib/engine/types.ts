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

export type Seat = 0 | 1 | 2 | 3 | 4;
export type Color = 'red' | 'yellow' | 'green' | 'blue' | 'black';
export type Rank = 1 | 2 | 3 | 4 | 5;
export type PieceId = string;
export type Config = {
  seed: number;
  rules: string;
  catalog: string;
  seats: { color: Color; rune: Rune | 'random' }[];
};
export type Player = {
  rune: Rune;
  color: Color;
  followers: number;
  crowds: number;
  coins: number;
  invocations: 0 | 1 | 2;
  hand: CardId[];
  privileges: CardId[];
  placements: number;
  prayed: boolean;
};
export type Zone =
  | { kind: 'stock' | 'ready' | 'ritual' }
  | { kind: 'altar'; at: Place }
  | { kind: 'board'; at: Place; stake: number; boost: number };
export type Piece = { seat: Seat; value: Rank | 'patriarch'; zone: Zone };
export type Crown = { owner: Seat; sinceTurn: number; spent: boolean } | null;
export type Contest = {
  at: Place;
  control: Seat | null;
  invert: boolean;
  blocked: boolean;
  result: null | {
    eligible: Seat[];
    influence: number[];
    winner: Seat | null;
    usedCommunity: Seat[];
  };
};
export type GameState = {
  config: Config;
  revision: number;
  rng: number;
  turn: number;
  first: Seat;
  lastWinner: Seat | null;
  celebrating: Seat | null;
  players: Player[];
  pieces: Record<PieceId, Piece>;
  piles: Record<Family, CardId[]>;
  market: [CardId | null, CardId | null, CardId | null];
  supremacy: Crown;
  contest: Contest | null;
  stack: Frame[];
  outcome: null | {
    winner: Seat;
    ways: ('altars' | 'crowds' | 'invocations')[];
  };
};
export type EffectId = string;
export type Choice = {
  field: 'piece' | 'card' | 'place' | 'variant' | 'amount' | 'slot' | 'altar';
  value: string | number;
};
export type Start =
  | {
      kind: 'celebrate';
      reward: 'miracles' | 'followers' | 'intrigues' | 'priest' | 'coins';
      rank?: Rank;
    }
  | {
      kind:
        | 'declineCelebration'
        | 'pray'
        | 'skipPrayer'
        | 'endTrade'
        | 'pass'
        | 'declineEffect';
    }
  | { kind: 'preach'; piece: PieceId; at: Place }
  | { kind: 'prayerEffect' | 'takeEffect'; at: Place }
  | { kind: 'sell' | 'play'; card: CardId }
  | { kind: 'buy'; slot: 0 | 1 | 2 }
  | { kind: 'ability'; id: EffectId };
export type Frame =
  | {
      kind:
        | 'celebration'
        | 'intention'
        | 'prayer'
        | 'trade'
        | 'round'
        | 'winner'
        | 'community';
      queue: Seat[];
    }
  | {
      kind: 'select';
      actor: Seat;
      source: Start | 'revealed';
      mode?: 'duplicity' | 'revealed' | 'hand';
      id: EffectId;
      picked: Choice[];
    }
  | { kind: 'give'; queue: Seat[]; to: Seat; handOnly: boolean }
  | { kind: 'loseAltar'; actor: Seat }
  | { kind: 'keep'; actor: Seat; drawn: CardId[] }
  | {
      kind: 'resolve';
      actor: Seat;
      id: EffectId;
      held: CardId[];
      picked: Choice[];
      step: number;
      remaining: number;
    }
  | { kind: 'offer'; role: 'winner' | 'community'; actor: Seat }
  | { kind: 'scan'; next: number }
  | { kind: 'cleanup' | 'endTurn' };

export type Decision =
  | Start
  | { kind: 'pick'; choice: Choice }
  | { kind: 'finishSelection' }
  | { kind: 'give' | 'keep'; card: CardId }
  | { kind: 'loseAltar'; piece: PieceId };

export type Action = { actor: Seat; revision: number; decision: Decision };
// Photographie publique avant le retrait des mises, les bénéfices et le nettoyage.
export type PublicScore = {
  winner: Seat | null;
  priority: 'control' | 'stake' | 'inverted' | 'influence';
  blocked: boolean;
  standings: { seat: Seat; influence: number; power: number }[];
};
export type EventRecord = {
  score?: PublicScore;
  code: string;
  values: (number | string)[];
  audience: 'public' | Seat[];
};
export type Transition = { state: GameState; events: EventRecord[] };
