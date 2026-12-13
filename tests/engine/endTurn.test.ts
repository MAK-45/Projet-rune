import { expect, it } from 'vitest';
import {
  createDecisionEngine,
  createGame,
  IllegalAction,
  placeRules,
  type GameState,
  type Decision,
  type Action,
  type RoundActions,
} from '../../src/lib/engine';
import { endTurn } from '../../src/lib/engine/endTurn';
import {
  destroyAltar,
  returnPriest,
  ritual,
} from '../../src/lib/engine/pieces';
import { lose } from '../../src/lib/engine/resources';
import type { Place, Seat } from '../../src/lib/engine/types';
import { game, config, checked, place, grant, frozen } from './fixtures';
import { pray, pass, end } from './place-fixtures';

const decline: Decision = { kind: 'declineEffect' };
const accept = (at: Place): Decision => ({ kind: 'takeEffect', at });
const preach = (piece: string, at: Place): Decision => ({
  kind: 'preach',
  piece,
  at,
});

function session(initial: GameState, actions?: RoundActions) {
  const engine = createDecisionEngine(placeRules(actions));
  let state = initial;
  const journal: Action[] = [];
  const legal = () => engine.getLegalActions(state);
  function play(...decisions: Decision[]) {
    return decisions.flatMap((decision) => {
      const action = {
        actor: legal()[0].actor,
        revision: state.revision,
        decision,
      };
      const step = engine.transition(frozen(state), action);
      journal.push(action);
      state = step.state;
      return step.events;
    });
  }
  return {
    get state() {
      return state;
    },
    engine,
    legal,
    journal,
    play,
  };
}

function altars(state: GameState, seat: Seat, count: number) {
  const ids = Object.keys(state.pieces).filter(
    (id) =>
      state.pieces[id].seat === seat && state.pieces[id].zone.kind === 'stock',
  );
  for (let i = 0; i < count; i++)
    state.pieces[ids[i]].zone = { kind: 'altar', at: (i + 1) as Place };
}

function close(state: GameState) {
  return checked(
    endTurn(frozen({ ...state, stack: [{ kind: 'endTurn' }] })).state,
  );
}

it.each([4, 5, 6])('V01 · seuil à cinq Autels (%i)', (count) => {
  const s = game();
  altars(s, 1, count);
  expect(close(s).outcome).toEqual(
    count >= 5 ? { winner: 1, ways: ['altars'] } : null,
  );
});
it.each([3, 4, 5])('V01 · seuil à quatre Foules (%i)', (count) => {
  const s = game();
  s.players[1].crowds = count;
  expect(close(s).outcome).toEqual(
    count >= 4 ? { winner: 1, ways: ['crowds'] } : null,
  );
});
it.each([1, 2] as const)('V01 · seuil à deux Invocations (%i)', (count) => {
  const s = game();
  s.players[1].invocations = count;
  expect(close(s).outcome).toEqual(
    count === 2 ? { winner: 1, ways: ['invocations'] } : null,
  );
});

it('V01 · la quatrième Foule ne coupe pas la ronde suivante, la seconde Invocation départage les candidats', () => {
  const s = game();
  s.players[0].crowds = 3;
  s.players[1].invocations = 1;
  place(s, '0:P', 12);
  s.pieces['1:1:a'].zone = { kind: 'board', at: 13, stake: 0, boost: 27 };
  const r = session(s);
  r.play(pray, { kind: 'skipPrayer' }, end, pray, end, pass, pass, accept(12));
  expect(r.state.players[0].crowds).toBe(4);
  expect(r.state.contest?.at).toBe(13);
  expect(r.state.outcome).toBeNull();
  const events = r.play(pass, pass, accept(13));
  expect(events.at(-1)).toEqual({
    code: 'victory',
    values: [1, 'invocations'],
    audience: 'public',
  });
  expect(r.state.outcome).toEqual({ winner: 1, ways: ['invocations'] });
  expect(r.state.stack).toEqual([]);
  expect(r.legal()).toEqual([]);
  expect(r.state.turn).toBe(1);
});

it.each(['crowds', 'altars'])(
  'V02 · la condition perdue avant le contrôle ne compte plus (%s)',
  (way) => {
    const s = game();
    if (way === 'crowds') s.players[0].crowds = 4;
    else altars(s, 0, 5);
    place(s, '0:P', 12);
    // Dernière ronde préparée. Le jeu réel de I5 et I8 relève des étapes 3.14–15.
    s.stack = [
      { kind: 'scan', next: 13 },
      { kind: 'cleanup' },
      { kind: 'round', queue: [1] },
    ];
    s.contest = {
      at: 12,
      control: null,
      blocked: false,
      invert: false,
      result: null,
    };
    const effect: Decision = { kind: 'ability', id: 'loss' };
    const r = session(s, () => [
      {
        decision: effect,
        apply: (state) => ({
          state: checked(
            way === 'crowds'
              ? lose(state, 0, 'crowds', 1)
              : destroyAltar(state, '0:1:b'),
          ),
          events: [],
        }),
      },
    ]);
    r.play(effect, decline);
    expect(r.state.outcome).toBeNull();
    expect(r.state.turn).toBe(2);
    expect(r.state.players[0].crowds).toBe(way === 'crowds' ? 3 : 0);
    expect(
      Object.values(r.state.pieces).filter((p) => p.zone.kind === 'altar'),
    ).toHaveLength(way === 'altars' ? 4 : 0);
  },
);

it('V03 · toutes les voies du vainqueur, PD actuelle et arrêt définitif avant réfection', () => {
  const s = createGame(config(['Saturne', 'Mercure', 'Orcus']));
  altars(s, 0, 5);
  altars(s, 1, 5);
  s.players[1].invocations = 1;
  s.players[1].crowds = 4;
  s.players[2].invocations = 1;
  s.celebrating = 1;
  s.pieces['2:P'].zone = { kind: 'ritual' };
  grant(s, 0, s.market[1]!);
  const final = close(s);
  expect(final.outcome).toEqual({ winner: 1, ways: ['altars', 'crowds'] });
  expect(final.market).toEqual(s.market);
  expect(final.piles).toEqual(s.piles);
  expect(final.pieces['2:P'].zone.kind).toBe('ritual');
  expect(final.turn).toBe(1);
  const engine = createDecisionEngine(placeRules());
  expect(engine.resume(JSON.parse(JSON.stringify(final)), []).state).toEqual(
    final,
  );
  expect(() =>
    engine.applyAction(frozen(final), {
      actor: 0,
      revision: final.revision,
      decision: pray,
    }),
  ).toThrow(IllegalAction);
});

it('V04 · visibles restantes sous la pile dans l’ordre et trois nouvelles cartes', () => {
  const s = game();
  const [x, hole, y] = s.market;
  grant(s, 0, hole!);
  s.players[0].privileges.push(...s.piles.privilege.splice(4));
  const [a, b, c, d] = s.piles.privilege;
  const next = close(s);
  expect(next.market).toEqual([a, b, c]);
  expect(next.piles.privilege).toEqual([d, x, y]);
  expect(next.rng).toBe(s.rng);
});
it('V04 · pile insuffisante, recyclage des visibles puis trous à droite', () => {
  const s = game();
  const [x, y, z] = s.market;
  grant(s, 0, x!);
  grant(s, 0, z!);
  s.players[0].privileges.push(...s.piles.privilege.splice(1));
  const next = close(s);
  expect(next.market).toEqual([s.piles.privilege[0], y, null]);
  expect(next.piles.privilege).toEqual([]);
});

it('V05 · dernier vainqueur même sous Inquisition, puis L13 vidé', () => {
  const s = createGame(config(['Mars', 'Mercure']));
  s.pieces['1:1:a'].zone = { kind: 'altar', at: 7 };
  place(s, '0:P', 11);
  place(s, '1:P', 13);
  s.players[0].placements = 1;
  s.players[1].placements = 1;
  s.pieces['0:2:a'].zone = { kind: 'ritual' };
  const block: Decision = { kind: 'ability', id: 'block' };
  const leave: Decision = { kind: 'ability', id: 'leave' };
  const r = session(s, (state) => {
    if (state.contest?.at === 11)
      return [
        {
          decision: block,
          apply: (current) => ({
            state: {
              ...current,
              contest: { ...current.contest!, blocked: true },
            },
            events: [],
          }),
        },
      ];
    if (state.contest?.at === 13)
      return [
        {
          decision: leave,
          apply: (current) => ({
            state: checked(returnPriest(current, '1:P')),
            events: [],
          }),
        },
      ];
    return [];
  });
  r.play(pray, end, pray, end, pass, pass);
  expect(r.state.lastWinner).toBe(1);
  r.play(block, pass);
  expect(r.state.lastWinner).toBe(0);
  r.play(leave, pass);
  expect(r.state).toMatchObject({
    turn: 2,
    first: 0,
    lastWinner: null,
    contest: null,
    stack: [{ kind: 'intention', queue: [0, 1] }],
  });
  for (const p of r.state.players)
    expect(p).toMatchObject({ placements: 0, prayed: false });
  expect(r.state.pieces['0:2:a'].zone.kind).toBe('ready');
  expect(r.state.pieces['1:1:a'].zone).toEqual({ kind: 'altar', at: 7 });
});

it('A13 et V04 · deux tours vides conservent le PJ, le marché plein et la seed', () => {
  const s = createGame(config(['Mars', 'Mercure']));
  const r = session(s);
  for (const turn of [2, 3]) {
    const events = r.play(pray, end, pray, end);
    expect(events.map((e) => e.code)).toEqual([
      'pray',
      'endTrade',
      'pray',
      'endTrade',
      'turnStarted',
    ]);
    expect(r.state).toEqual({ ...s, turn, revision: 4 * (turn - 1) });
  }
});

it('C09 · un Prêtre libéré en L1 paie un Rituel en L3 et redevient disponible au tour suivant', () => {
  const s = game();
  place(s, '0:3:a', 1);
  place(s, '0:1:a', 3);
  place(s, '0:2:a', 4);
  const cost: Decision = { kind: 'ability', id: 'ritual' };
  const r = session(s, (state, actor) =>
    ritual(state, actor, '0:3:a', 3)
      ? [
          {
            decision: cost,
            apply: (current) => ({
              state: checked(ritual(current, actor, '0:3:a', 3)),
              events: [],
            }),
          },
        ]
      : [],
  );
  r.play(pray, end, pray, end, pass, pass, decline);
  expect(r.state.contest?.at).toBe(3);
  r.play(cost, pass, decline);
  expect(r.state.contest?.at).toBe(4);
  expect(r.state.pieces['0:3:a'].zone.kind).toBe('ritual');
  expect(r.legal().map((a) => a.decision)).toEqual([pass]);
  r.play(pass, pass, decline);
  expect(r.state.turn).toBe(2);
  expect(r.state.pieces['0:3:a'].zone.kind).toBe('ready');
});

it('La Suprématie du Forum ouvre la Célébration suivante une seule fois', () => {
  const r = session(game());
  r.play(preach('0:P', 4), pray, end, pray, end, pass, pass, accept(4));
  expect(r.state.turn).toBe(2);
  expect(r.state.stack.at(-1)).toEqual({ kind: 'celebration', queue: [0] });
  r.play({ kind: 'celebrate', reward: 'coins' }, pray, end);
  expect(r.state).toMatchObject({
    turn: 3,
    celebrating: null,
    supremacy: { owner: 0, sinceTurn: 1, spent: true },
    stack: [{ kind: 'intention', queue: [0, 1] }],
  });
});

it('Premier tour des règles · Mercure gagne à égalité et accède au Port, rejeu identique', () => {
  const s = game();
  const r = session(s);
  const events = r.play(
    preach('0:3:a', 3),
    preach('1:3:a', 3),
    pray,
    end,
    pray,
    end,
    pass,
    pass,
    accept(3),
  );
  expect(r.state).toMatchObject({
    turn: 2,
    first: 0,
    revision: 9,
    players: [
      { followers: 3, coins: 5 },
      { followers: 2, coins: 6 },
    ],
  });
  for (const id of ['0:3:a', '1:3:a'])
    expect(r.state.pieces[id].zone.kind).toBe('ready');
  expect(r.legal().map((a) => a.decision)).toContainEqual(preach('0:3:a', 9));
  expect(r.engine.replay({ config: s.config, actions: r.journal })).toEqual({
    state: r.state,
    events,
  });
});
it('Variante · Mars ajoute son 1, gagne 4 à 3 et prend la main', () => {
  const r = session(game());
  r.play(
    preach('0:3:a', 3),
    preach('1:3:a', 3),
    pray,
    end,
    preach('1:1:a', 3),
    pray,
    end,
    pass,
    pass,
    accept(3),
  );
  expect(r.state).toMatchObject({
    turn: 2,
    first: 1,
    players: [
      { coins: 6, followers: 2 },
      { coins: 5, followers: 3 },
    ],
  });
  expect(r.legal()[0].actor).toBe(1);
});
