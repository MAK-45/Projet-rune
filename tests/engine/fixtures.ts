import { assertInvariants } from '../../src/lib/engine/invariants';
import { createGame } from '../../src/lib/engine/setup';
import type {
  GameState,
  PieceId,
  Place,
  Seat,
} from '../../src/lib/engine/types';
import type { Color, Config, Rune } from '../../src/lib/engine/types';

const colors: Color[] = ['red', 'blue', 'yellow', 'green', 'black'];

export function config(
  runes: (Rune | 'random')[] = ['Mercure', 'Mars'],
): Config {
  return {
    seed: 1,
    rules: 'prototype-1',
    catalog: 'prototype-1',
    seats: runes.map((rune, i) => ({ color: colors[i], rune })),
  };
}

export function game() {
  return createGame(config());
}

export function place(state: GameState, id: PieceId, at: Place = 6, stake = 0) {
  state.pieces[id].zone = { kind: 'board', at, stake, boost: 0 };
}

export function grant(state: GameState, seat: Seat, id: string) {
  const pile = state.piles.privilege;
  const slot = state.market.indexOf(id);
  if (slot !== -1) state.market[slot] = null;
  else {
    const index = pile.indexOf(id);
    if (index === -1) throw new Error('Privilège absent');
    pile.splice(index, 1);
  }
  state.players[seat].privileges.push(id);
}

export function checked(state: GameState | null): GameState {
  if (!state) throw new Error('Opération refusée');
  assertInvariants(state);
  return state;
}

export function frozen(state: GameState) {
  function freeze(value: unknown) {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
  }
  freeze(checked(state));
  return state;
}
