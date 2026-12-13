import type { Option } from './actions';
import { selectionOptions, type SelectionFrame } from './frames';
import { buildAltar } from './pieces';
import { pay } from './resources';
import type { GameState } from './types';

export function altarOptions(
  state: GameState,
  frame: SelectionFrame,
): Option[] {
  const { actor } = frame;
  const price = 5;
  if (state.players[actor].coins < price) return [];
  const ids = Object.keys(state.pieces).filter((id) => {
    const { zone } = state.pieces[id];
    if (zone.kind !== 'board' || (state.contest && zone.at < state.contest.at))
      return false;
    return buildAltar(state, actor, id) !== null;
  });
  return selectionOptions(
    frame,
    { field: 'piece', ids, minimum: 1, ordered: false },
    (rest, [choice]) => {
      const paid = pay(rest, actor, 'coins', price);
      const built = paid && buildAltar(paid, actor, String(choice.value));
      if (!built) throw new Error('Construction impossible');
      return {
        state: built,
        events: [
          {
            code: 'placeEffect',
            values: [actor, 7, choice.value],
            audience: 'public',
          },
        ],
      };
    },
  );
}
