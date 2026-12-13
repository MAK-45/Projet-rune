import type { Option } from './actions';
import { replaceTop, type SelectionFrame } from './frames';
import { movePriest, returnPriest } from './pieces';
import { gain, pay } from './resources';
import type { GameState, PieceId, Place, Seat, Transition } from './types';

const destinations = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;

export function stakePriests(state: GameState, actor: Seat) {
  if (state.players[actor].coins < destinations[0]) return [];
  return Object.keys(state.pieces).filter((id) => {
    const { seat, zone } = state.pieces[id];
    return seat === actor && zone.kind === 'board' && zone.at === 2;
  });
}

// Traquenard transfère la mise libérée, même si la banque était vide.
export function claimStake(state: GameState, actor: Seat, id: PieceId) {
  const zone = state.pieces[id]?.zone;
  if (zone?.kind !== 'board' || !zone.stake || zone.at !== state.contest?.at)
    return null;
  const released = returnPriest(state, id);
  return released && gain(released, actor, 'coins', zone.stake);
}

function commitStake(
  state: GameState,
  actor: Seat,
  id: PieceId,
  at: Place,
): Transition {
  const paid = pay(state, actor, 'coins', at);
  if (!paid) throw new Error('Mise impayable');
  const other = Object.keys(paid.pieces).find((key) => {
    const { zone } = paid.pieces[key];
    return zone.kind === 'board' && zone.at === at && zone.stake > 0;
  });
  // Les deux mises retournent à la banque sans exposer de double porteur.
  if (other) {
    const first = returnPriest(paid, other);
    const both = first && returnPriest(first, id);
    if (!both) throw new Error('Collision sans porteur');
    return {
      state: both,
      events: [
        {
          code: 'collision',
          values: [actor, id, at, other],
          audience: 'public',
        },
      ],
    };
  }
  const moved = movePriest(paid, actor, id, at);
  if (!moved) throw new Error('Porteur indisponible');
  const piece = moved.pieces[id];
  if (piece.zone.kind !== 'board') throw new Error('Porteur hors plateau');
  moved.pieces[id] = { ...piece, zone: { ...piece.zone, stake: at } };
  return {
    state: moved,
    events: [{ code: 'stake', values: [actor, id, at], audience: 'public' }],
  };
}

export function stakeOptions(
  state: GameState,
  frame: SelectionFrame,
): Option[] {
  const { actor, picked } = frame;
  const priests = stakePriests(state, actor);
  if (!picked.length)
    return priests.map((value) => {
      const choice = { field: 'piece', value } as const;
      return {
        decision: { kind: 'pick', choice },
        apply: (current) => ({
          state: replaceTop(current, { ...frame, picked: [choice] }),
          events: [{ code: 'selection', values: [1], audience: [actor] }],
        }),
      };
    });
  const { field, value } = picked[0];
  if (
    picked.length !== 1 ||
    field !== 'piece' ||
    typeof value !== 'string' ||
    !priests.includes(value)
  )
    return [];
  return destinations
    .filter((at) => at <= state.players[actor].coins)
    .map((at) => ({
      decision: { kind: 'pick', choice: { field: 'place', value: at } },
      apply: (current) => commitStake(replaceTop(current), actor, value, at),
    }));
}
