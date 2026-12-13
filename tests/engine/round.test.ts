import { expect, it } from 'vitest';
import {
  createGame,
  createDecisionEngine,
  intentionRules,
  roundRules,
  IllegalAction,
  type GameState,
  type Decision,
  type PlaceEffect,
  type RoundActions,
} from '../../src/lib/engine';
import { replaceTop } from '../../src/lib/engine/frames';
import { ritual, returnPriest } from '../../src/lib/engine/pieces';
import { gain } from '../../src/lib/engine/resources';
import { config, game, grant, place, frozen, checked } from './fixtures';

// La fin de tour appartient à 3.11. Le témoin enregistre le passage de relais.
function scenario(
  initial: GameState,
  effect: PlaceEffect = () => null,
  actions: RoundActions = () => [],
) {
  const engine = createDecisionEngine(
    intentionRules(
      () => null,
      roundRules(actions, effect, {
        options() {
          throw new Error('Décision inattendue');
        },
        advance(state, frame) {
          expect(frame.kind).toBe('endTurn');
          expect(state.contest).toBeNull();
          return {
            state: replaceTop(state, {
              kind: 'intention',
              queue: [state.first],
            }),
            events: [{ code: 'end', values: [], audience: 'public' }],
          };
        },
      }),
    ),
  );
  let state: GameState = {
    ...initial,
    stack: [
      { kind: 'intention', queue: [] },
      { kind: 'trade', queue: [initial.first] },
    ],
  };
  const legal = () => engine.getLegalActions(state);
  const actor = () => legal()[0].actor;
  function play(decision: Decision = { kind: 'pass' }) {
    const result = engine.transition(frozen(state), {
      actor: actor(),
      revision: state.revision,
      decision,
    });
    state = result.state;
    return result.events;
  }
  const start = play({ kind: 'endTrade' });
  return {
    play,
    start,
    actor,
    legal,
    get state() {
      return state;
    },
  };
}
const decline: Decision = { kind: 'declineEffect' };
const accept: Decision = { kind: 'takeEffect', at: 6 };
const benefit: PlaceEffect = (_, seat) => (state) => ({
  state: checked(gain(state, seat, 'coins', 6)),
  events: [],
});

it('C01 · un passage par siège depuis le PJ, absents compris', () => {
  const s = createGame(config(['Mars', 'Mercure', 'Uranus']));
  place(s, '0:1:a');
  const r = scenario(
    s,
    () => null,
    () => [
      {
        decision: { kind: 'ability', id: 'test' },
        apply: (state) => ({ state, events: [] }),
      },
    ],
  );
  expect(r.actor()).toBe(1);
  r.play({ kind: 'ability', id: 'test' });
  expect(r.actor()).toBe(2);
  r.play();
  expect(r.actor()).toBe(0);
  expect(r.play().at(-1)?.code).toBe('end');
  expect(() => r.play()).toThrow(IllegalAction);
});
it('C02 · un déplacement après L2 active L7 sans revisiter les Lieux précédents', () => {
  const s = game();
  place(s, '0:1:a', 2);
  place(s, '1:2:a', 9);
  const r = scenario(s, (_, actor, at) =>
    at === 2 && actor === 0
      ? (state) => {
          const moved = structuredClone(state);
          place(moved, '0:1:a', 7, 7);
          return { state: moved, events: [] };
        }
      : null,
  );
  expect(r.state.contest?.at).toBe(2);
  r.play();
  r.play();
  r.play({ kind: 'takeEffect', at: 2 });
  expect(r.state.contest?.at).toBe(7);
  r.play();
  r.play();
  expect(r.state.contest?.at).toBe(9);
  expect(r.state.pieces['0:1:a'].zone.kind).toBe('ready');
});
it('C05 · vider le Lieu ne coupe pas la ronde et préserve le dernier vainqueur', () => {
  const s = game();
  s.lastWinner = 1;
  place(s, '0:1:a');
  const r = scenario(s, benefit, () => [
    {
      decision: { kind: 'ability', id: 'leave' },
      apply: (state) => ({
        state: checked(returnPriest(state, '0:1:a')),
        events: [],
      }),
    },
  ]);
  r.play({ kind: 'ability', id: 'leave' });
  expect(r.actor()).toBe(1);
  expect(r.play().map((e) => e.code)).toEqual(['pass', 'score', 'end']);
  expect(r.state.lastWinner).toBe(1);
  expect(r.state.players.map((p) => p.coins)).toEqual([5, 5]);
});
function market() {
  const s = createGame(config(['Mercure', 'Mars', 'Uranus']));
  place(s, '0:5:a');
  place(s, '1:1:a');
  s.pieces['2:1:a'].zone = { kind: 'altar', at: 6 };
  grant(s, 1, 'P3-06');
  return s;
}
it.each([true, false])(
  'C06 · refus du vainqueur puis Communauté acceptée = %s',
  (take) => {
    const r = scenario(market(), benefit);
    r.play();
    r.play();
    r.play();
    expect(r.actor()).toBe(0);
    r.play(decline);
    expect(r.actor()).toBe(1);
    expect(r.state.players[2].coins).toBe(5);
    r.play(take ? accept : decline);
    expect(r.state.players.map((p) => p.coins)).toEqual([5, take ? 11 : 7, 7]);
    expect(r.state.pieces['2:1:a'].zone.kind).toBe('altar');
  },
);
it('C06 · revérifie les ressources avant la Communauté', () => {
  const s = market();
  s.players[0].coins = 89;
  const r = scenario(s, (state, actor, at) =>
    gain(state, actor, 'coins', 6) ? benefit(state, actor, at) : null,
  );
  r.play();
  r.play();
  r.play();
  expect(r.play(accept).at(-1)?.code).toBe('end');
  expect(r.state.players.map((p) => p.coins)).toEqual([90, 5, 5]);
});
it.each([true, false])(
  'C08 · le vainqueur détenteur de P3 ne choisit qu’une fois, acceptation = %s',
  (take) => {
    const s = game();
    grant(s, 0, 'P3-06');
    place(s, '0:3:a');
    place(s, '1:1:a');
    const r = scenario(s, benefit);
    r.play();
    r.play();
    expect(r.play(take ? accept : decline).at(-1)?.code).toBe('end');
    expect(r.state.players.map((p) => p.coins)).toEqual([take ? 11 : 5, 7]);
  },
);
it('C09 · un Prêtre libéré en L1 peut payer un Rituel en L3 et reste engagé en L4', () => {
  const s = game();
  place(s, '0:3:a', 1);
  place(s, '1:1:a', 3);
  place(s, '1:2:a', 4);
  const r = scenario(
    s,
    () => null,
    (state, actor) =>
      ritual(state, actor, '0:3:a', 3)
        ? [
            {
              decision: { kind: 'ability', id: 'ritual' },
              apply: (current) => ({
                state: checked(ritual(current, actor, '0:3:a', 3)),
                events: [],
              }),
            },
          ]
        : [],
  );
  expect(r.legal()).toHaveLength(1);
  r.play();
  r.play();
  expect(r.state.contest?.at).toBe(3);
  r.play({ kind: 'ability', id: 'ritual' });
  r.play();
  expect(r.state.contest?.at).toBe(4);
  expect(r.state.pieces['0:3:a'].zone.kind).toBe('ritual');
  expect(r.legal()).toHaveLength(1);
});
it('C10 · contrôle absent sous Inquisition, ni bénéfice ni Aumône', () => {
  const s = createGame(config(['Mercure', 'Mars', 'Uranus']));
  place(s, '0:1:a');
  place(s, '1:2:a');
  grant(s, 0, 'P3-06');
  const r = scenario(s, benefit, (_, actor) => [
    {
      decision: { kind: 'ability', id: 'test' },
      apply: (state) => ({
        state: {
          ...state,
          contest: {
            ...state.contest!,
            ...(actor === 1 ? { blocked: true } : { control: actor }),
          },
        },
        events: [],
      }),
    },
  ]);
  for (let i = 0; i < 3; i++) r.play({ kind: 'ability', id: 'test' });
  expect(r.state.lastWinner).toBe(2);
  expect(r.state.contest).toBeNull();
  expect(r.state.players.map((p) => p.coins)).toEqual([5, 5, 5]);
});
it('T06 · Autel seul, Noviciats, exclusion du célébrant et persistance', () => {
  const s = createGame(config(['Mercure', 'Mars', 'Uranus']));
  s.celebrating = 1;
  s.pieces['1:1:a'].zone = { kind: 'altar', at: 1 };
  s.pieces['2:1:a'].zone = { kind: 'altar', at: 6 };
  grant(s, 2, 'P6');
  const r = scenario(s, benefit);
  expect(r.state.contest?.at).toBe(6);
  r.play();
  expect(r.actor()).toBe(2);
  r.play();
  expect(r.state.contest?.result?.influence[2]).toBe(5);
  r.play(decline);
  expect(r.state.lastWinner).toBe(2);
  expect(r.state.pieces).toEqual(s.pieces);
});
it('Aucun Lieu occupé, aucune ronde', () => {
  expect(scenario(game()).start.map((e) => e.code)).toEqual([
    'endTrade',
    'end',
  ]);
});
it('L13 · annonce le seuil manqué sans proposer le bénéfice', () => {
  const s = game();
  place(s, '0:1:a', 13);
  const r = scenario(s, benefit);
  r.play();
  expect(r.play().map((e) => e.code)).toEqual([
    'pass',
    'score',
    'invocationFailed',
    'end',
  ]);
});

it('Rejoue les poses et les prières jusqu’au choix du vainqueur, puis reprend la sauvegarde', () => {
  const engine = createDecisionEngine(
    intentionRules(
      () => null,
      roundRules(() => [], benefit, {
        options: () => [],
        advance() {
          throw new Error('Fin de tour inattendue');
        },
      }),
    ),
  );
  const decisions: Decision[] = [
    { kind: 'preach', piece: '0:3:a', at: 6 },
    { kind: 'preach', piece: '1:3:a', at: 6 },
    { kind: 'pray' },
    { kind: 'endTrade' },
    { kind: 'pray' },
    { kind: 'endTrade' },
    { kind: 'pass' },
    { kind: 'pass' },
  ];
  const actors = [0, 1, 0, 0, 1, 1, 0, 1] as const;
  const actions = decisions.map((decision, revision) => ({
    actor: actors[revision],
    revision,
    decision,
  }));
  const before = engine.replay({
    config: config(),
    actions: actions.slice(0, 7),
  });
  const resumed = engine.resume(
    JSON.parse(JSON.stringify(before.state)),
    actions.slice(7),
  );
  const replayed = engine.replay({ config: config(), actions });
  expect(resumed.state).toEqual(replayed.state);
  expect([...before.events, ...resumed.events]).toEqual(replayed.events);
  expect(resumed.state.stack.at(-1)).toEqual({ kind: 'winner', queue: [0] });
  expect(resumed.state.revision).toBe(8);
});
