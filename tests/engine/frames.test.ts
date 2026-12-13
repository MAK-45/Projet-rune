import { expect, test } from 'vitest';
import {
  advanceQueue,
  currentActor,
  replaceTop,
  selectionOptions,
  settle,
  type SelectionFrame,
} from '../../src/lib/engine/frames';
import { game, frozen } from './fixtures';

test('le décideur avance une fois, même en cas de réponse imbriquée', () => {
  const s = frozen(game());
  const next = advanceQueue(s, true);
  expect(next.stack).toEqual([{ kind: 'intention', queue: [1, 0] }]);
  const answer = replaceTop(next, next.stack[0], {
    kind: 'give',
    queue: [0],
    to: 1,
    handOnly: true,
  });
  expect(currentActor(answer.stack.at(-1)!)).toBe(0);
  const result = settle(
    { state: advanceQueue(answer), events: [] },
    (state) => ({ state: replaceTop(state), events: [] }),
  );
  expect(result.state).toEqual(next);
  expect(currentActor(result.state.stack[0])).toBe(1);
});

test('une résolution automatique ne demande pas de réponse à son auteur', () => {
  const frame = {
    kind: 'resolve',
    id: 'test',
    actor: 1,
    held: [],
    picked: [],
    step: 0,
    remaining: 1,
  } as const;
  const s = game();
  s.stack.push({ ...frame, held: [], picked: [] });
  const result = settle({ state: frozen(s), events: [] }, (state) => ({
    state: replaceTop(state),
    events: [{ code: 'done', values: [], audience: 'public' }],
  }));
  expect(result.state.stack).toHaveLength(1);
  expect(result.events.map((e) => e.code)).toEqual(['done']);
});

test('INT04 · fin explicite à quatre pièces, sans engagement anticipé', () => {
  const frame: SelectionFrame = {
    kind: 'select',
    id: 'test',
    actor: 0,
    source: 'revealed',
    picked: [],
  };
  const s = game();
  s.stack.push(frame);
  let state = frozen(s);
  const ids = ['a', 'b', 'c', 'd'];
  for (let i = 0; i <= 4; i++) {
    const current = state.stack.at(-1);
    if (current?.kind !== 'select') throw new Error('Sélection absente');
    const options = selectionOptions(
      current,
      { ids, field: 'piece', minimum: 4, variable: true, ordered: false },
      (state, choices) => ({
        state,
        events: [
          {
            code: 'commit',
            values: choices.map((c) => c.value),
            audience: [0],
          },
        ],
      }),
    );
    expect(options).toHaveLength(1);
    const step = options[0].apply(state);
    if (i < 4)
      expect(step.events).toEqual([
        { code: 'selection', values: [i + 1], audience: [0] },
      ]);
    else
      expect(step.events).toEqual([
        { code: 'commit', values: ids, audience: [0] },
      ]);
    state = step.state;
  }
  expect(state.stack).toEqual(game().stack);
});

test('un état non terminal ne peut rester sans décideur', () => {
  const s = replaceTop(game());
  expect(() =>
    settle({ state: s, events: [] }, () => ({ state: s, events: [] })),
  ).toThrow(/sans décideur/);
});
