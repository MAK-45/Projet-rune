import { expect, test } from 'vitest';
import {
  createDecisionEngine,
  IllegalAction,
  type Action,
  type Rules,
  type GameState,
} from '../../src/lib/engine';
import {
  advanceQueue,
  replaceTop,
  selectionOptions,
} from '../../src/lib/engine/frames';
import { pay } from '../../src/lib/engine/resources';
import { config, frozen, game } from './fixtures';

// Scénario de protocole isolé : chaque siège choisit deux identifiants avant un débit.
// Aucun effet fictif n'est enregistré dans le catalogue du jeu.
const rules: Rules = {
  options(_state, frame, actor) {
    if (frame.kind === 'intention')
      return [
        {
          decision: { kind: 'ability', id: 'test' },
          apply(state) {
            const next = advanceQueue(state);
            return {
              state: {
                ...next,
                stack: [
                  ...next.stack,
                  {
                    kind: 'select',
                    id: 'test',
                    actor,
                    source: { kind: 'ability', id: 'test' },
                    picked: [],
                  },
                ],
              },
              events: [],
            };
          },
        },
      ];
    if (frame.kind === 'select')
      return selectionOptions(
        frame,
        { field: 'card', ids: ['b', 'a'], minimum: 2, ordered: true },
        (state, choices) => ({
          state: pay(state, actor, 'coins', 1)!,
          events: [
            {
              code: 'chosen',
              values: choices.map((c) => c.value),
              audience: [actor],
            },
          ],
        }),
      );
    return [];
  },
  advance(state) {
    return {
      state: {
        ...replaceTop(state),
        outcome: { winner: 0, ways: ['crowds'] },
        players: state.players.map((p, i) =>
          i === 0 ? { ...p, crowds: 4 } : p,
        ),
      },
      events: [{ code: 'end', values: [0], audience: 'public' }],
    };
  },
};
const engine = createDecisionEngine(rules);
const { getLegalActions, applyAction, transition } = engine;

test('D06 · journal complet, sauvegarde pendant une sélection, mêmes événements et options', () => {
  let state = frozen(game());
  const actions: Action[] = [];
  const history = [state];
  const events = [];
  for (let i = 0; i < 6; i++) {
    const options = getLegalActions(state);
    expect(getLegalActions(state)).toEqual(options);
    expect(options.map((a) => a.actor)).toEqual(
      options.map(() => (i < 3 ? 0 : 1)),
    );
    const action = options.at(-1)!;
    expect(action.revision).toBe(i);
    const step = transition(state, action);
    expect(applyAction(state, action)).toEqual(step.state);
    expect(step.state.revision).toBe(i + 1);
    expect(step.state.rng).toBe(state.rng);
    expect(step.state.players[action.actor].coins).toBe(i % 3 === 2 ? 4 : 5);
    expect(() => applyAction(step.state, action)).toThrow(IllegalAction);
    actions.push(action);
    events.push(...step.events);
    state = frozen(step.state);
    history.push(state);
    const replayed = engine.replay({ config: config(), actions });
    expect(replayed).toEqual({ state, events });
    expect(getLegalActions(replayed.state)).toEqual(getLegalActions(state));
  }
  expect(events).toEqual([
    { code: 'selection', values: [1], audience: [0] },
    { code: 'chosen', values: ['b', 'a'], audience: [0] },
    { code: 'selection', values: [1], audience: [1] },
    { code: 'chosen', values: ['b', 'a'], audience: [1] },
    { code: 'end', values: [0], audience: 'public' },
  ]);
  expect(getLegalActions(state)).toEqual([]);
  const journal = JSON.parse(JSON.stringify({ config: config(), actions }));
  expect(engine.replay(journal)).toEqual({ state, events });
  const restored = JSON.parse(JSON.stringify(history[2]));
  expect(engine.resume(restored, actions.slice(2))).toEqual({
    state,
    events: events.slice(1),
  });
  expect(() => engine.resume(restored, actions)).toThrow(IllegalAction);
});

test('toutes les branches admises ont une suite et conservent les entrées', () => {
  function visit(state: GameState): number {
    frozen(state);
    const options = getLegalActions(state);
    if (state.outcome) return 1;
    expect(options.length).toBeGreaterThan(0);
    let count = 0;
    for (const action of options) {
      for (const invalid of [
        { ...action, actor: action.actor === 0 ? 1 : 0 } as const,
        { ...action, revision: action.revision + 1 },
        { ...action, decision: { kind: 'pass' } as const },
      ]) {
        expect(() => transition(state, invalid)).toThrow(IllegalAction);
      }
      count += visit(applyAction(state, action));
    }
    return count;
  }
  expect(visit(game())).toBe(4);
});

test('les décisions injectées ou mal formées ne modifient ni piles ni générateur', () => {
  const s = game();
  const state = frozen(applyAction(s, getLegalActions(s)[0]));
  const before = JSON.stringify(state);
  const valid = getLegalActions(state)[0];
  for (const invalid of [
    null,
    {},
    [],
    { ...valid, extra: undefined },
    { ...valid, actor: '0' },
    {
      ...valid,
      decision: { kind: 'pick', choice: { field: 'card', value: 'c' } },
    },
    {
      ...valid,
      decision: {
        kind: 'pick',
        choice: { field: 'card', value: 'b', cost: 0 },
      },
    },
    { ...valid, decision: { kind: 'finishSelection' } },
  ]) {
    expect(() => transition(state, invalid as Action)).toThrow(IllegalAction);
  }
  expect(JSON.stringify(state)).toBe(before);
});

const broken: [string, (s: GameState) => void, RegExp][] = [
  [
    'carte dupliquée',
    (s) => s.players[0].hand.push(s.piles.miracle[0]),
    /Carte dupliquée/,
  ],
  ['stock négatif', (s) => (s.players[1].crowds = 17), /Stock de Foules/],
  [
    'mise sans porteur',
    (s) => Object.assign(s.pieces['0:P'].zone, { stake: 3 }),
    /Mise sans porteur/,
  ],
  ['siège invalide', (s) => (s.first = 4), /Siège/],
];
test.each(broken)(
  'D07 · contrôle après transition pour %s',
  (_, edit, reason) => {
    const invalidEngine = createDecisionEngine({
      ...rules,
      options: () => [
        {
          decision: { kind: 'pass' },
          apply() {
            const state = game();
            edit(state);
            return { state, events: [] };
          },
        },
      ],
    });
    const state = frozen(game());
    expect(() =>
      invalidEngine.transition(state, invalidEngine.getLegalActions(state)[0]),
    ).toThrow(reason);
  },
);

test('D07 · refus d’une révision fractionnaire à la reprise', () => {
  expect(() => engine.resume({ ...game(), revision: 0.5 }, [])).toThrow(
    /Révision/,
  );
});

test('D07 · une sauvegarde doit attendre une décision possible ou être terminale', () => {
  expect(() => engine.resume({ ...game(), stack: [] }, [])).toThrow(/décideur/);
  expect(() =>
    engine.resume(
      {
        ...game(),
        stack: [
          {
            kind: 'select',
            id: 'test',
            actor: 0,
            source: 'revealed',
            picked: [{ field: 'card', value: 'absente' }],
          },
        ],
      },
      [],
    ),
  ).toThrow(/option/);
  expect(() =>
    engine.resume({ ...game(), outcome: { winner: 0, ways: ['altars'] } }, []),
  ).toThrow(/Pile/);
});
