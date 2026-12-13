import type { Option } from './actions';
import { replaceTop } from './frames';
import { destroyAltar } from './pieces';
import type { Frame, GameState, Seat } from './types';

export function altarIds(state: GameState, actor: Seat) {
  return Object.keys(state.pieces).filter((id) => {
    const piece = state.pieces[id];
    return piece.seat === actor && piece.zone.kind === 'altar';
  });
}

export function lossOptions(state: GameState, actor: Seat): Option[] {
  return altarIds(state, actor).map((piece) => ({
    decision: { kind: 'loseAltar', piece },
    apply(current) {
      const after = destroyAltar(current, piece);
      if (!after) throw new Error('Autel absent');
      return {
        state: replaceTop(after),
        events: [
          { code: 'loseAltar', values: [actor, piece], audience: 'public' },
        ],
      };
    },
  }));
}

export function handGiftOptions(
  state: GameState,
  frame: Extract<Frame, { kind: 'give' }>,
): Option[] {
  const {
    to,
    queue: [from, ...queue],
  } = frame;
  return state.players[from].hand.map((card) => ({
    decision: { kind: 'give', card },
    apply(current) {
      const players = current.players.slice();
      const donor = players[from];
      const recipient = players[to];
      players[from] = {
        ...donor,
        hand: donor.hand.filter((id) => id !== card),
      };
      players[to] = { ...recipient, hand: [...recipient.hand, card] };
      const next = { ...current, players };
      return {
        state: queue.length
          ? replaceTop(next, { ...frame, queue })
          : replaceTop(next),
        events: [
          { code: 'give', values: [from, to, card], audience: [from, to] },
        ],
      };
    },
  }));
}
