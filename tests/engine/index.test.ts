import { expect, test } from 'vitest';
import {
  createGame,
  createDecisionEngine,
  IllegalAction,
  type Journal,
} from '../../src/lib/engine';
import { config } from './fixtures';

test('API publique · une décision forcée doit être enregistrée, même si elle est unique', () => {
  const engine = createDecisionEngine({
    options: () => [
      {
        decision: { kind: 'pass' },
        apply(state) {
          return {
            state: { ...state, stack: [{ kind: 'intention', queue: [1] }] },
            events: [],
          };
        },
      },
    ],
    advance() {
      throw new Error('Avance inattendue');
    },
  });
  const start = createGame(config());
  const actions = engine.getLegalActions(start);
  expect(actions).toEqual([
    { actor: 0, revision: 0, decision: { kind: 'pass' } },
  ]);
  const journal: Journal = { config: start.config, actions };
  const next = engine.replay(journal).state;
  expect(next).toEqual(engine.applyAction(start, actions[0]));
  expect(engine.getLegalActions(next)).toEqual([
    { actor: 1, revision: 1, decision: { kind: 'pass' } },
  ]);
  expect(() =>
    engine.replay({ ...journal, actions: [...actions, ...actions] }),
  ).toThrow(IllegalAction);
});
