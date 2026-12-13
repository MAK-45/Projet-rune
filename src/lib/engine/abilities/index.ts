import { minerveOptions } from './minerve';
import { poseidonOptions } from './poseidon';
import { fortunaOptions, loyalty } from './fortuna';
import { marsOptions } from './mars';
import { mercureOptions, mercureEffect } from './mercure';
import { uranusOptions, virtues } from './uranus';
import type { Option } from '../actions';
import { replaceTop, type SelectionFrame } from '../frames';
import type { GameState, Seat } from '../types';
import { select } from './common';
import { orcusOptions, resurrection } from './orcus';
import { ancientWill, saturneOptions } from './saturne';

export function availableIds(state: GameState, actor: Seat) {
  const { rune, invocations } = state.players[actor];
  const prefix = {
    Orcus: 'O',
    Saturne: 'S',
    Mercure: 'E',
    Uranus: 'U',
    Fortuna: 'F',
    Mars: 'MARS',
    Minerve: 'N',
    Poseidon: 'PSE',
  }[rune];
  return (invocations ? [3, 4] : [1, 2]).map((n) => prefix + n);
}

function choices(state: GameState, frame: SelectionFrame) {
  switch (frame.id) {
    case 'F2':
    case 'F3':
    case 'F4':
      return fortunaOptions(state, frame);
    case 'MARS1':
    case 'MARS2':
    case 'MARS3':
    case 'MARS4':
      return marsOptions(state, frame);
    case 'N1':
    case 'N2':
    case 'N3':
    case 'N4':
      return minerveOptions(state, frame);
    case 'PSE1':
    case 'PSE2':
    case 'PSE3':
    case 'PSE4':
      return poseidonOptions(state, frame);
    case 'E1':
    case 'E2':
      return mercureOptions(state, frame);
    case 'U1':
    case 'U3':
    case 'U4':
      return uranusOptions(state, frame);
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
    const direct: Record<
      string,
      (
        s: GameState,
        a: Seat,
        id: string,
      ) => import('../types').Transition | null
    > = {
      F1: loyalty,
      O4: resurrection,
      S4: ancientWill,
      E3: mercureEffect,
      E4: mercureEffect,
      U2: virtues,
    };
    if (direct[id]) {
      const result = direct[id](state, actor, id);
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
