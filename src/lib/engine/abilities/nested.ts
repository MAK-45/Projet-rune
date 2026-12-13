import type { Option } from '../actions';
import { revealIntrigue } from '../cards';
import { replaceTop, type SelectionFrame } from '../frames';
import {
  intrigueActions,
  intrigueOptions,
  intrigueEffect,
  targetedIntrigue,
} from '../intrigues';
import { miracleActions, miracleOptions } from '../miracles';
import { drawCards, gain } from '../resources';
import type { GameState, Frame, Seat, Choice, Transition } from '../types';
import { select, resolveAbility } from './common';

export function schedule(
  state: GameState,
  actor: Seat,
  id: string,
  remaining = 1,
): GameState {
  const frame: Frame = {
    kind: 'resolve',
    actor,
    id,
    remaining,
    step: 0,
    held: [],
    picked: [],
  };
  return { ...state, stack: [...state.stack, frame] };
}

export function resumeAbility(
  state: GameState,
  frame: Extract<Frame, { kind: 'resolve' }>,
): Transition {
  const { actor, id, remaining } = frame;
  const rest = replaceTop(state);
  if (id === 'F3') {
    const next =
      remaining > 1 ? schedule(rest, actor, id, remaining - 1) : rest;
    const card = next.piles.intrigue[0];
    if (!card) return { state: rest, events: [] };
    const target = targetedIntrigue(next, actor, card, 'revealed');
    if (target) {
      const result = target.apply(next);
      result.events.unshift({
        code: 'reveal',
        values: [actor, card],
        audience: 'public',
      });
      return result;
    }
    return revealIntrigue(next, actor, intrigueEffect)!;
  }
  if (id === 'MARS4')
    return { state: drawCards(rest, actor, 'miracle', 2) ?? rest, events: [] };
  if (id === 'PSE2') {
    const drawn = drawCards(rest, actor, 'intrigue', 1) ?? rest;
    return { state: gain(drawn, actor, 'coins', 3) ?? drawn, events: [] };
  }
  throw new Error('Suite inconnue');
}

// Recalculer les cibles sur la projection payée, sans exposer ou débiter le coût avant la dernière cible.
export function nestedCards(
  original: GameState,
  paid: GameState,
  frame: SelectionFrame,
  choices: Choice[],
): Option[] {
  const { id, actor } = frame;
  const mode = id === 'MARS1' ? 'duplicity' : 'hand';
  const pending = id === 'MARS1' ? paid : schedule(paid, actor, id);
  const options = [
    ...(id === 'MARS4' ? [] : intrigueActions(pending, actor, mode)),
    ...(id === 'PSE2' ? [] : miracleActions(pending, actor, mode)),
  ];
  function follow(s: GameState, options: Option[], index: number): Option[] {
    const output: Option[] = [];
    for (const option of options) {
      const d = option.decision;
      const choice =
        d.kind === 'play'
          ? { field: 'card' as const, value: d.card }
          : d.kind === 'pick'
            ? d.choice
            : null;
      if (!choice) continue;
      const wanted = choices[index];
      if (
        wanted &&
        (choice.field !== wanted.field || choice.value !== wanted.value)
      )
        continue;
      const result = option.apply(s);
      const top = result.state.stack.at(-1);
      const selecting = top?.kind === 'select';
      if (wanted) {
        if (!selecting) return [];
        return follow(
          result.state,
          top.id === 'miracle'
            ? miracleOptions(result.state, top)
            : intrigueOptions(result.state, top),
          index + 1,
        );
      }
      output.push({
        decision: { kind: 'pick', choice },
        apply: () =>
          selecting
            ? select(original, { ...frame, picked: [...frame.picked, choice] })
            : {
                state: result.state,
                events: [
                  ...resolveAbility(paid, actor, id).events,
                  ...result.events,
                ],
              },
      });
    }
    return output;
  }
  return follow(pending, options, 0);
}
