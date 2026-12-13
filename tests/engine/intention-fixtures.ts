import { expect } from 'vitest';
import {
  createDecisionEngine,
  intentionRules,
  type Decision,
  type GameState,
  type PrayerEffect,
} from '../../src/lib/engine';
import { replaceTop } from '../../src/lib/engine/frames';
import { frozen } from './fixtures';

// Double de test limité à la frontière de la Résolution.
export function engine(
  effect: PrayerEffect = () => (state) => ({ state, events: [] }),
) {
  return createDecisionEngine(
    intentionRules(effect, {
      advance(state, frame) {
        expect(frame).toEqual({ kind: 'scan', next: 1 });
        return {
          state: replaceTop(state, { kind: 'round', queue: [state.first] }),
          events: [],
        };
      },
      options() {
        return [
          {
            decision: { kind: 'pass' },
            apply() {
              throw new Error('Hors scénario');
            },
          },
        ];
      },
    }),
  );
}
export const { getLegalActions, applyAction } = engine();
export function play(state: GameState, decision: Decision) {
  const { actor, revision } = getLegalActions(state)[0];
  return applyAction(frozen(state), { actor, revision, decision });
}
export function prayAndFinish(state: GameState) {
  return play(play(state, { kind: 'pray' }), { kind: 'endTrade' });
}
