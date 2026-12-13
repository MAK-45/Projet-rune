import type { GameState, Seat } from '../../src/lib/engine/types';
import { secretCard } from '../../src/lib/engine/cards';
import { game, place } from './fixtures';

export function deal(state: GameState, actor: Seat, ...ids: string[]) {
  for (const id of ids) {
    const card = secretCard(state, id);
    if (!card) throw new Error('Carte inconnue');
    const pile = state.piles[card.family];
    const index = pile.indexOf(id);
    if (index < 0) throw new Error('Carte absente');
    state.players[actor].hand.push(...pile.splice(index, 1));
  }
}

export function round() {
  const state = game();
  place(state, '0:1:a', 6);
  state.contest = {
    at: 6,
    control: null,
    invert: false,
    blocked: false,
    result: null,
  };
  state.stack = [
    { kind: 'scan', next: 7 },
    { kind: 'cleanup' },
    { kind: 'round', queue: [0, 1] },
  ];
  return state;
}
