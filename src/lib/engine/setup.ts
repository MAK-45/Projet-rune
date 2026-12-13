import { getCatalog } from './catalog';
import { assertConfig, assertInvariants } from './invariants';
import { Rng } from './rng';
import type { Config, GameState, Piece, Player, Rune, Seat } from './types';

function initialPieces(players: Player[]) {
  const pieces: Record<string, Piece> = {};
  for (const index of players.keys()) {
    const seat = index as Seat;
    pieces[seat + ':P'] = { seat, value: 'patriarch', zone: { kind: 'ready' } };
    for (const value of [1, 2, 3, 4, 5] as const) {
      for (const copy of ['a', 'b', 'c']) {
        const ready = copy === 'a' && value <= 3;
        pieces[`${seat}:${value}:${copy}`] = {
          seat,
          value,
          zone: { kind: ready ? 'ready' : 'stock' },
        };
      }
    }
  }
  return pieces;
}

export function createGame(config: Config): GameState {
  assertConfig(config);
  const { seed, rules, catalog, seats } = config;
  const rng = new Rng(seed);
  const data = getCatalog(catalog);
  const choices = seats.map((s) => s.rune);
  const available = (Object.keys(data.power) as Rune[]).filter(
    (r) => !choices.includes(r),
  );
  const drawn = choices.includes('random') ? rng.shuffle(available) : [];
  let next = 0;
  const players = seats.map(({ color, rune }): Player => ({
    color,
    rune: rune === 'random' ? drawn[next++] : rune,
    coins: 5,
    followers: 2,
    crowds: 0,
    invocations: 0,
    hand: [],
    privileges: [],
    placements: 0,
    prayed: false,
  }));
  const first = players.reduce<number>(
    (best, p, i) =>
      data.power[p.rune].light > data.power[players[best].rune].light
        ? i
        : best,
    0,
  ) as Seat;
  const queue = players.map((_, i) => ((first + i) % players.length) as Seat);

  function deal(cards: readonly { id: string }[]) {
    return rng.shuffle(cards.map((c) => c.id).sort());
  }
  const miracle = deal(data.miracles);
  const [a, b, c, ...privilege] = deal(data.privileges);
  const intrigue = deal(data.intrigues);
  const state: GameState = {
    config: {
      seed,
      rules,
      catalog,
      seats: seats.map(({ color, rune }) => ({ color, rune })),
    },
    revision: 0,
    rng: rng.state,
    turn: 1,
    first,
    lastWinner: null,
    celebrating: null,
    players,
    pieces: initialPieces(players),
    piles: { miracle, privilege, intrigue },
    market: [a, b, c],
    supremacy: null,
    contest: null,
    stack: [{ kind: 'intention', queue }],
    outcome: null,
  };
  assertInvariants(state);
  return state;
}
