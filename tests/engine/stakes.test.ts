import { expect, it } from 'vitest';
import {
  IllegalAction,
  placeEffect,
  type Decision,
  type GameState,
} from '../../src/lib/engine';
import { scoreContest } from '../../src/lib/engine/contest';
import { localInfluence } from '../../src/lib/engine/influence';
import {
  buildAltar,
  movePriest,
  reinforce,
  returnPriest,
  upgrade,
} from '../../src/lib/engine/pieces';
import { bank } from '../../src/lib/engine/resources';
import { claimStake } from '../../src/lib/engine/stakes';
import { checked, frozen, game, grant, place } from './fixtures';
import { scenario, pray, end, pass } from './place-fixtures';

const prayer: Decision = { kind: 'prayerEffect', at: 2 };
const accept: Decision = { kind: 'takeEffect', at: 2 };
const piece = (value: string): Decision => ({
  kind: 'pick',
  choice: { field: 'piece', value },
});
const destination = (value: number): Decision => ({
  kind: 'pick',
  choice: { field: 'place', value },
});

function balance(state: GameState, expectedBank: number) {
  const coins = state.players.reduce((sum, p) => sum + p.coins, 0);
  const stakes = Object.values(state.pieces).reduce(
    (sum, { zone }) => sum + (zone.kind === 'board' ? zone.stake : 0),
    0,
  );
  expect(bank(state)).toBe(expectedBank);
  expect(expectedBank + coins + stakes).toBe(100);
}

it('L2a · le Patriarche à zéro gagne contre 20 sans réussir l’Invocation', () => {
  const s = game();
  Object.assign(s.players[0], { coins: 13, followers: 0 });
  place(s, '0:P', 2);
  for (const id of ['1:5:a', '1:5:b', '1:5:c', '1:3:a', '1:2:a'])
    place(s, id, 13);
  expect(localInfluence(s, 1, 13).influence).toBe(20);
  const r = scenario(s);
  r.play(pray, end, pray, end, pass, pass, accept, piece('0:P'));
  expect(r.state.players[0].coins).toBe(13);
  expect(r.legal().map((a) => a.decision)).toEqual(
    expect.arrayContaining(
      Array.from({ length: 11 }, (_, i) => destination(i + 3)),
    ),
  );
  expect(r.legal()).toHaveLength(11);
  for (const at of [2, 3.5, 14])
    expect(() => r.play(destination(at))).toThrow(IllegalAction);
  const resumed = scenario(JSON.parse(JSON.stringify(r.state)));
  resumed.play(destination(13));
  expect(resumed.state.contest?.at).toBe(13);
  expect(resumed.state.players[0].coins).toBe(0);
  expect(resumed.state.pieces['0:P'].zone).toEqual({
    kind: 'board',
    at: 13,
    boost: 0,
    stake: 13,
  });
  balance(resumed.state, 82);
  const events = resumed.play(pass, pass);
  expect(events).toContainEqual({
    code: 'invocationFailed',
    values: [0],
    audience: 'public',
  });
  expect(resumed.state.lastWinner).toBe(0);
  expect(resumed.state.players[0].invocations).toBe(0);
  expect(resumed.state.players[1].coins).toBe(8);
  balance(resumed.state, 92);
});

it('L2a · prix exact en Prière, sans Dîme ni rang supplémentaire', () => {
  const s = game();
  Object.assign(s.players[0], {
    coins: 3,
    crowds: 1,
    placements: 4,
    followers: 0,
  });
  grant(s, 1, 'P4-04');
  place(s, '0:1:a', 2);
  place(s, '0:P', 4);
  place(s, '1:P', 2);
  const r = scenario(s);
  r.play(pray, prayer);
  expect(r.legal().map((a) => a.decision)).toEqual([piece('0:1:a')]);
  expect(() => r.play(piece('1:P'))).toThrow(IllegalAction);
  const events = r.play(piece('0:1:a'));
  expect(events[0].audience).toEqual([0]);
  expect(r.legal().map((a) => a.decision)).toEqual([destination(3)]);
  expect(() => r.play(destination(4))).toThrow(IllegalAction);
  expect(r.state.players[0].coins).toBe(3);
  r.play(destination(3));
  expect(r.state.players[0]).toMatchObject({
    coins: 0,
    placements: 4,
    crowds: 1,
    followers: 0,
  });
  expect(r.state.players[1].coins).toBe(5);
  expect(r.state.stack.at(-1)?.kind).toBe('trade');
  expect(r.state.pieces['0:1:a'].zone).toMatchObject({ at: 3, stake: 3 });
  balance(r.state, 92);
});

it('L2b · Autel seul, Prêtre adverse et solde insuffisant ne permettent aucune mise', () => {
  const s = game();
  s.players[0].crowds = 1;
  s.pieces['0:1:a'].zone = { kind: 'altar', at: 2 };
  place(s, '1:P', 2);
  const r = scenario(s);
  r.play(pray);
  expect(() => r.play(prayer)).toThrow(IllegalAction);
  const poor = game();
  poor.players[0].coins = 2;
  place(poor, '0:P', 2);
  expect(placeEffect(poor, 0, 2)).toBeNull();
});

it('L2b · le contrôle sans Prêtre ne donne pas de choix au vainqueur', () => {
  const s = game();
  place(s, '1:1:a', 2);
  const r = scenario(s, () => [
    {
      decision: { kind: 'ability', id: 'control' },
      apply: (state) => ({
        state: { ...state, contest: { ...state.contest!, control: 0 } },
        events: [],
      }),
    },
  ]);
  const events = r.play(
    pray,
    end,
    pray,
    end,
    { kind: 'ability', id: 'control' },
    pass,
  );
  expect(events.at(-1)?.code).toBe('end');
  expect(r.state.lastWinner).toBe(0);
  expect(r.state.players[1].coins).toBe(6);
});

it('L2c · collision entre Prière et victoire puis troisième arrivée par Communauté', () => {
  const s = game();
  Object.assign(s.players[0], { coins: 18, crowds: 1 });
  s.players[1].coins = 9;
  grant(s, 0, 'P3-02');
  place(s, '0:P', 2);
  place(s, '0:1:a', 2);
  place(s, '1:3:a', 2);
  const r = scenario(s);
  r.play(
    pray,
    prayer,
    piece('0:P'),
    destination(9),
    end,
    pray,
    end,
    pass,
    pass,
  );
  balance(r.state, 73);
  const events = r.play(accept, piece('1:3:a'), destination(9));
  expect(events.map((e) => e.code)).toEqual(['selection', 'collision']);
  expect(r.state.pieces['0:P'].zone.kind).toBe('ready');
  expect(r.state.pieces['1:3:a'].zone.kind).toBe('ready');
  balance(r.state, 91);
  expect(r.state.stack.at(-1)?.kind).toBe('community');
  r.play(accept, piece('0:1:a'), destination(9));
  expect(r.state.contest?.at).toBe(9);
  expect(r.state.pieces['0:1:a'].zone).toMatchObject({ at: 9, stake: 9 });
  expect(r.state.players.map((p) => p.coins)).toEqual([0, 0]);
  balance(r.state, 91);
  r.play(pass, pass);
  expect(r.state.lastWinner).toBe(0);
  balance(r.state, 100);
});

it('L2c · deux porteurs de même couleur repartent, le Lieu vidé est sauté', () => {
  const s = game();
  Object.assign(s.players[0], { coins: 18, crowds: 1 });
  place(s, '0:1:a', 2);
  place(s, '0:2:a', 2);
  const r = scenario(s);
  r.play(
    pray,
    prayer,
    piece('0:1:a'),
    destination(9),
    end,
    pray,
    end,
    pass,
    pass,
  );
  const events = r.play(accept, piece('0:2:a'), destination(9));
  expect(events.map((e) => e.code)).toEqual(['selection', 'collision', 'end']);
  expect(r.state.players[0].coins).toBe(0);
  expect(r.state.pieces['0:1:a'].zone.kind).toBe('ready');
  expect(r.state.pieces['0:2:a'].zone.kind).toBe('ready');
  balance(r.state, 95);
});

it('L2c · collision immédiate pendant les prières, sans priorité résiduelle', () => {
  const s = game();
  for (const p of s.players) Object.assign(p, { coins: 9, crowds: 1 });
  place(s, '0:P', 2);
  place(s, '1:P', 2);
  place(s, '0:1:a', 9);
  place(s, '1:3:a', 9);
  const r = scenario(s);
  r.play(
    pray,
    prayer,
    piece('0:P'),
    destination(9),
    end,
    pray,
    prayer,
    piece('1:P'),
    destination(9),
  );
  expect(r.state.contest).toBeNull();
  expect(r.state.stack.at(-1)?.kind).toBe('trade');
  balance(r.state, 100);
  r.play(end, pass, pass);
  expect(r.state.lastWinner).toBe(1);
});

function carrier() {
  const s = game();
  place(s, '0:3:a', 8, 8);
  place(s, '1:1:a', 8);
  s.contest = {
    at: 8,
    control: null,
    invert: true,
    blocked: false,
    result: null,
  };
  return s;
}
it('T07 et L2d · échange sur place puis départ, retrait ou conversion', () => {
  const s = checked(
    upgrade(checked(reinforce(carrier(), 0, '0:3:a', 7)), 0, '0:3:a', 2),
  );
  expect(localInfluence(s, 0, 8).influence).toBe(12);
  balance(s, 82);
  const id = '0:5:a';
  const moved = checked(movePriest(frozen(s), 0, id, 9));
  expect(moved.pieces[id].zone).toEqual({
    kind: 'board',
    at: 9,
    stake: 0,
    boost: 0,
  });
  expect(movePriest(s, 1, id, 9)).toBeNull();
  expect(movePriest(s, 0, id, 8)).toBeNull();
  for (const after of [
    moved,
    checked(buildAltar(s, 0, id)),
    checked(returnPriest(s, id)),
  ])
    balance(after, 90);
});
it('L2d et C04 · la mise prime sur le Calice, le contrôle prime sur la mise', () => {
  const s = carrier();
  for (const control of [null, 1] as const) {
    const result = checked(
      scoreContest(frozen({ ...s, contest: { ...s.contest!, control } })),
    );
    expect(result.lastWinner).toBe(control ?? 0);
    balance(result, 90);
  }
});
it('L2d · Traquenard transfère seulement la mise locale même à banque vide', () => {
  const s = carrier();
  s.players[0].coins = 78;
  place(s, '1:P', 9, 9);
  balance(s, 0);
  expect(claimStake(s, 1, '1:P')).toBeNull();
  expect(claimStake(s, 1, '1:1:a')).toBeNull();
  const after = checked(claimStake(frozen(s), 1, '0:3:a'));
  expect(after.players[1].coins).toBe(13);
  expect(after.pieces['0:3:a'].zone.kind).toBe('ready');
  expect(claimStake(after, 1, '0:3:a')).toBeNull();
  balance(after, 0);
});
