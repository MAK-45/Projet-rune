import { selectionDecisions, type Selection } from '../actions';
import type { Option } from '../actions';
import { currentContest } from '../contest';
import type { SelectionFrame } from '../frames';
import type { GameState, Seat, Transition } from '../types';

export function resolveAbility(
  state: GameState,
  actor: Seat,
  id: string,
): Transition {
  return {
    state,
    events: [{ code: 'ability', values: [actor, id], audience: 'public' }],
  };
}

export function localTokens(state: GameState, actor: Seat) {
  const { at } = currentContest(state);
  return Object.keys(state.pieces).filter((id) => {
    const { seat, value, zone } = state.pieces[id];
    return (
      seat === actor &&
      value !== 'patriarch' &&
      zone.kind === 'board' &&
      zone.at === at
    );
  });
}

export function select(state: GameState, frame: SelectionFrame): Transition {
  return {
    state: { ...state, stack: [...state.stack, frame] },
    events: [
      {
        code: 'selection',
        values: [frame.picked.length],
        audience: [frame.actor],
      },
    ],
  };
}

// Projeter le coût et la cible ensemble. Seul le choix retenu engage la projection.
export function pieceOptions(
  ids: string[],
  project: (piece: string) => Transition | null,
): Option[] {
  const options: Option[] = [];
  for (const value of ids) {
    const result = project(value);
    if (result)
      options.push({
        decision: { kind: 'pick', choice: { field: 'piece', value } },
        apply: () => result,
      });
  }
  return options;
}

// Les paramètres antérieurs sont privés et restent sans effet sur la partie.
export function prefix(
  state: GameState,
  frame: SelectionFrame,
  choice: import('../types').Choice,
): Option {
  return {
    decision: { kind: 'pick', choice },
    apply: () => select(state, { ...frame, picked: [...frame.picked, choice] }),
  };
}
export function discardPrefix(
  state: GameState,
  frame: SelectionFrame,
  plan: Selection,
) {
  return selectionDecisions(plan, frame.picked).flatMap((d) =>
    d.kind === 'pick' ? [prefix(state, frame, d.choice)] : [],
  );
}
