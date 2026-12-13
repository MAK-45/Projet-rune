import { assertInvariants } from './invariants';
import { selectionDecisions, type Option, type Selection } from './actions';
import type { Choice, Frame, GameState, Seat, Transition } from './types';

export type SelectionFrame = Extract<Frame, { kind: 'select' }>;

export function currentActor(frame: Frame): Seat | undefined {
  if (frame.kind === 'resolve' || frame.kind === 'offer') return undefined;
  if ('actor' in frame) return frame.actor;
  if ('queue' in frame) return frame.queue[0];
  return undefined;
}

export function replaceTop(state: GameState, ...frames: Frame[]): GameState {
  return { ...state, stack: [...state.stack.slice(0, -1), ...frames] };
}

// La prochaine fenêtre est au sommet. Le siège courant n'est consommé qu'une fois.
export function advanceQueue(state: GameState, requeue = false): GameState {
  const frame = state.stack.at(-1);
  if (!frame || !('queue' in frame) || !frame.queue.length)
    throw new Error('File inactive');
  const [actor, ...queue] = frame.queue;
  if (requeue) queue.push(actor);
  return replaceTop(state, { ...frame, queue });
}

export function selectionOptions(
  frame: SelectionFrame,
  plan: Selection,
  commit: (state: GameState, choices: Choice[]) => Transition,
): Option[] {
  return selectionDecisions(plan, frame.picked).map((decision) => ({
    decision,
    apply(state) {
      const picked =
        decision.kind === 'pick'
          ? [...frame.picked, decision.choice]
          : frame.picked;
      if (
        decision.kind === 'finishSelection' ||
        (!plan.variable && picked.length === plan.minimum)
      ) {
        return commit(replaceTop(state), picked);
      }
      return {
        state: replaceTop(state, { ...frame, picked }),
        events: [
          {
            code: 'selection',
            values: [picked.length],
            audience: [frame.actor],
          },
        ],
      };
    },
  }));
}

// Une étape automatique ne consomme pas de révision et ne saute pas un choix forcé.
export function settle(
  result: Transition,
  advance: (state: GameState, frame: Frame) => Transition,
): Transition {
  let { state } = result;
  const events = [...result.events];
  let automatic = 0;
  while (!state.outcome) {
    const frame = state.stack.at(-1);
    if (!frame) throw new Error('Partie sans décideur');
    if (currentActor(frame) !== undefined) break;
    if (++automatic > 10000)
      throw new Error('Budget de transitions automatiques dépassé');
    const next = advance(state, frame);
    if (next.state === state)
      throw new Error('Transition automatique sans progression');
    state = next.state;
    assertInvariants(state);
    events.push(...next.events);
  }
  if (state.outcome && state.stack.length)
    throw new Error('Pile non vide en fin de partie');
  return { state, events };
}
