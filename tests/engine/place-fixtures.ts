import { expect } from 'vitest';
import {
  createDecisionEngine,
  placeRules,
  type Decision,
  type GameState,
  type RoundActions,
  type Rules,
} from '../../src/lib/engine';
import { replaceTop } from '../../src/lib/engine/frames';
import { frozen } from './fixtures';

// Isoler les effets de Lieu avant la réfection du marché et la remise à zéro.
export function scenario(
  initial: GameState,
  actions: RoundActions = () => [],
  options: Rules['options'] = () => [],
) {
  const engine = createDecisionEngine(
    placeRules(actions, {
      options,
      advance(state, frame) {
        expect(frame.kind).toBe('endTurn');
        return {
          state: replaceTop(state, { kind: 'intention', queue: [state.first] }),
          events: [{ code: 'end', values: [], audience: 'public' }],
        };
      },
    }),
  );
  let state = initial;
  const legal = () => engine.getLegalActions(state);
  const actor = () => legal()[0].actor;
  function play(...decisions: Decision[]) {
    return decisions.flatMap((decision) => {
      const result = engine.transition(frozen(state), {
        actor: actor(),
        revision: state.revision,
        decision,
      });
      state = result.state;
      return result.events;
    });
  }
  return {
    get state() {
      return state;
    },
    play,
    actor,
    legal,
  };
}
export const pray: Decision = { kind: 'pray' };
export const end: Decision = { kind: 'endTrade' };
export const pass: Decision = { kind: 'pass' };
