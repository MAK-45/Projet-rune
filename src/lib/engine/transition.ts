import { IllegalAction, matches, ordered, type Option } from './actions';
import { currentActor, settle } from './frames';
import { assertInvariants } from './invariants';
import { createGame } from './setup';
import type {
  Action,
  Config,
  EventRecord,
  Frame,
  GameState,
  Seat,
  Transition,
} from './types';

export type Rules = {
  options: (state: GameState, frame: Frame, actor: Seat) => readonly Option[];
  advance: (state: GameState, frame: Frame) => Transition;
};

// Le journal complet reste privé, hors de l'état exposé aux joueurs.
export type Journal = { config: Config; actions: readonly Action[] };

export function createDecisionEngine(rules: Rules) {
  function candidates(state: GameState) {
    if (state.outcome) return [];
    const frame = state.stack.at(-1);
    const actor = frame && currentActor(frame);
    if (!frame || actor === undefined)
      throw new Error('État sans décideur actif');
    const options = ordered(rules.options(state, frame, actor));
    if (!options.length) throw new Error('Décision sans option légale');
    return options.map(({ decision, apply }) => ({
      action: { actor, revision: state.revision, decision },
      apply,
    }));
  }

  function getLegalActions(state: GameState): readonly Action[] {
    return candidates(state).map(({ action }) => action);
  }

  function transition(state: GameState, action: Action): Transition {
    const selected = candidates(state).find((candidate) =>
      matches(candidate.action, action),
    );
    if (!selected) throw new IllegalAction();
    const result = settle(selected.apply(state), rules.advance);
    const next = { ...result.state, revision: state.revision + 1 };
    assertInvariants(next);
    candidates(next);
    return { state: next, events: result.events };
  }

  function applyAction(state: GameState, action: Action) {
    return transition(state, action).state;
  }

  function resume(initial: GameState, actions: readonly Action[]): Transition {
    assertInvariants(initial);
    if (initial.outcome && initial.stack.length)
      throw new Error('Pile non vide en fin de partie');
    candidates(initial);
    let state = initial;
    const events: EventRecord[] = [];
    for (const action of actions) {
      const step = transition(state, action);
      state = step.state;
      events.push(...step.events);
    }
    return { state, events };
  }

  function replay(journal: Journal) {
    return resume(createGame(journal.config), journal.actions);
  }

  return { getLegalActions, transition, applyAction, resume, replay };
}
