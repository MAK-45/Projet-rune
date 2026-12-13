import { expect, it } from 'vitest';
import { viewFor, eventsFor, engine, type Action } from '../../src/lib/engine';
import { deal } from './card-fixtures';
import { game, place } from './fixtures';
import { setup, act, ability } from './ability-fixtures';

it('UI01 sépare les cartes de L11, les mains et les événements privés', () => {
  const s = game();
  deal(s, 1, 'M1a');
  place(s, '0:P', 11);
  s.stack = [{ kind: 'intention', queue: [0] }];
  const history: Action[] = [];
  let state = s;
  for (const kind of [
    'pray',
    'endTrade',
    'pass',
    'pass',
    'takeEffect',
  ] as const) {
    const a = engine
      .getLegalActions(state)
      .find((a) => a.decision.kind === kind)!;
    history.push(a);
    state = engine.applyAction(state, a);
  }
  const { events } = engine.resume(s, history);
  const owner = viewFor(state, 0);
  expect(owner.drawn).toEqual(s.piles.intrigue.slice(0, 2));
  expect(owner.options).toHaveLength(2);
  expect(owner.players[1].miracles).toBe(1);
  expect(JSON.stringify(owner)).not.toContain('M1a');
  for (const seat of [null, 1] as const) {
    const view = viewFor(state, seat);
    expect(view.options).toEqual([]);
    expect(view).not.toHaveProperty('seed');
    for (const id of owner.drawn)
      expect(JSON.stringify([view, eventsFor(events, seat)])).not.toContain(id);
  }
  owner.pieces['0:P'].zone = { kind: 'ready' };
  expect(state.pieces['0:P'].zone.kind).toBe('board');
});
it('UI01 protège les paramètres avant engagement', () => {
  const s = setup('Uranus');
  deal(s, 0, 'M1a', 'M1b');
  const p = act(s, ability('U1'), {
    kind: 'pick',
    choice: { field: 'card', value: 'M1a' },
  });
  expect(viewFor(p, 0).selection?.picked).toHaveLength(1);
  expect(JSON.stringify(viewFor(p, 1))).not.toContain('M1a');
});
it.each(['altars', 'crowds', 'invocations'])(
  'D06 conclut par %s après une ronde complète et rejoue à mi-parcours',
  (way) => {
    const s = game();
    s.first = 0;
    s.stack = [{ kind: 'intention', queue: [0, 1] }];
    s.players[0].followers = 9;
    if (way === 'crowds') s.players[0].crowds = 3;
    if (way === 'altars')
      for (const [i, p] of ['0:1:a', '0:2:a', '0:3:a', '0:4:a'].entries())
        s.pieces[p].zone = { kind: 'altar', at: ([1, 2, 3, 4] as const)[i] };
    if (way === 'invocations') {
      s.players[0].invocations = 1;
      s.supremacy = { owner: 0, sinceTurn: 1, spent: true };
      place(s, '0:P', 13);
      place(s, '0:4:a', 13);
    }
    place(s, '0:5:a', way === 'altars' ? 7 : way === 'crowds' ? 12 : 13);
    const actions: Action[] = [];
    let n = s;
    while (!n.outcome && actions.length < 60) {
      const action = engine
        .getLegalActions(n)
        .find(
          ({ decision: d }) =>
            ['pray', 'skipPrayer', 'endTrade', 'pass', 'pick'].includes(
              d.kind,
            ) ||
            (d.kind === 'takeEffect' && d.at >= 7) ||
            (d.kind === 'declineEffect' && (n.contest?.at ?? 0) < 7),
        )!;
      actions.push(action);
      n = engine.applyAction(n, action);
    }
    expect(n.outcome).toEqual({ winner: 0, ways: [way] });
    const mid = Math.floor(actions.length / 2);
    const a = engine.resume(s, actions.slice(0, mid));
    const b = engine.resume(
      JSON.parse(JSON.stringify(a.state)),
      actions.slice(mid),
    );
    expect(engine.resume(s, actions)).toEqual({
      state: n,
      events: [...a.events, ...b.events],
    });
  },
);
