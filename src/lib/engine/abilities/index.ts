import type { Option } from '../actions';
import { replaceTop, type SelectionFrame } from '../frames';
import type { GameState, Seat } from '../types';
import { select } from './common';
import { orcusOptions, resurrection } from './orcus';
import { ancientWill, saturneOptions } from './saturne';

function availableIds(state: GameState, actor: Seat) {
  const { rune, invocations } = state.players[actor];
  switch (rune) {
    case 'Orcus':
      return invocations ? ['O3', 'O4'] : ['O1', 'O2'];
    case 'Saturne':
      return invocations ? ['S3', 'S4'] : ['S1', 'S2'];
    default:
      return [];
  }
}

function choices(state: GameState, frame: SelectionFrame) {
  switch (frame.id) {
    case 'O1':
    case 'O2':
    case 'O3':
      return orcusOptions(state, frame.actor, frame.id);
    case 'S1':
    case 'S2':
    case 'S3':
      return saturneOptions(state, frame);
    default:
      return [];
  }
}

export function abilityOptions(state: GameState, frame: SelectionFrame) {
  if (
    frame.source === 'revealed' ||
    frame.source.kind !== 'ability' ||
    frame.source.id !== frame.id ||
    !availableIds(state, frame.actor).includes(frame.id)
  )
    return [];
  return choices(replaceTop(state), frame);
}

export function abilityActions(state: GameState, actor: Seat) {
  const options: Option[] = [];
  for (const id of availableIds(state, actor)) {
    const decision = { kind: 'ability', id } as const;
    if (id === 'O4' || id === 'S4') {
      const result =
        id === 'O4' ? resurrection(state, actor) : ancientWill(state, actor);
      if (result) options.push({ decision, apply: () => result });
    } else {
      const frame: SelectionFrame = {
        kind: 'select',
        id,
        source: decision,
        actor,
        picked: [],
      };
      if (choices(state, frame).length)
        options.push({ decision, apply: (current) => select(current, frame) });
    }
  }
  return options;
}
