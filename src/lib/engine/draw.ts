import type { Option } from './actions';
import { replaceTop } from './frames';
import { drawCards } from './resources';
import type { Frame, GameState, Seat, Transition } from './types';

export function drawIntrigues(state: GameState, actor: Seat): Transition {
  const pile = state.piles.intrigue;
  if (!pile.length) throw new Error('Pile d’Intrigues vide');
  const drawn = pile.slice(0, 2);
  const events: Transition['events'] = [
    { code: 'placeEffect', values: [actor, 11], audience: 'public' },
    { code: 'drawIntrigues', values: [...drawn], audience: [actor] },
  ];
  if (drawn.length === 1) {
    const next = drawCards(state, actor, 'intrigue', 1);
    if (!next) throw new Error('Intrigue indisponible');
    return { state: next, events };
  }
  const frame: Frame = { kind: 'keep', actor, drawn };
  return {
    state: {
      ...state,
      piles: { ...state.piles, intrigue: pile.slice(2) },
      stack: [...state.stack, frame],
    },
    events,
  };
}

export function keepOptions(frame: Extract<Frame, { kind: 'keep' }>): Option[] {
  const { actor, drawn } = frame;
  return drawn.map((card) => ({
    decision: { kind: 'keep', card },
    apply(state) {
      const players = state.players.slice();
      const player = players[actor];
      players[actor] = { ...player, hand: [...player.hand, card] };
      const intrigue = [
        ...drawn.filter((id) => id !== card),
        ...state.piles.intrigue,
      ];
      return {
        state: replaceTop({
          ...state,
          players,
          piles: { ...state.piles, intrigue },
        }),
        events: [{ code: 'keep', values: [card], audience: [actor] }],
      };
    },
  }));
}
