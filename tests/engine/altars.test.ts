import { expect, it } from 'vitest';
import {
  IllegalAction,
  placeEffect,
  type Decision,
} from '../../src/lib/engine';
import { localInfluence } from '../../src/lib/engine/influence';
import { bank } from '../../src/lib/engine/resources';
import { game, grant, place } from './fixtures';
import { scenario, pray, end, pass } from './place-fixtures';

const build = (value: string): Decision => ({
  kind: 'pick',
  choice: { field: 'piece', value },
});
const prayer: Decision = { kind: 'prayerEffect', at: 7 };
const accept: Decision = { kind: 'takeEffect', at: 7 };

it.each([7, 9] as const)(
  'L7 · construit en L%i après la victoire aux Artisans',
  (at) => {
    const s = game();
    place(s, '0:1:a', 7);
    place(s, '0:2:a', 9);
    place(s, '1:1:a', 7);
    const r = scenario(s);
    r.play(pray, end, pray, end, pass, pass, accept);
    expect(r.legal().map((a) => a.decision)).toEqual([
      build('0:1:a'),
      build('0:2:a'),
    ]);
    const id = at === 7 ? '0:1:a' : '0:2:a';
    r.play(build(id));
    expect(r.state.players.map((p) => p.coins)).toEqual([0, 7]);
    expect(r.state.pieces[id].zone).toEqual({ kind: 'altar', at });
    expect(r.state.contest?.at).toBe(9);
    expect(r.state.pieces['0:1:a'].zone.kind).toBe(
      at === 7 ? 'altar' : 'ready',
    );
  },
);

it('L7 et T05 · la Prière permet un Autel antérieur même avec un Autel adverse', () => {
  const s = game();
  Object.assign(s.players[0], { crowds: 3, placements: 3 });
  place(s, '0:2:a', 3);
  place(s, '0:2:b', 3);
  place(s, '0:P', 3);
  s.pieces['1:1:a'].zone = { kind: 'altar', at: 3 };
  grant(s, 1, 'P4-04');
  expect(localInfluence(s, 0, 3).influence).toBe(6);
  const r = scenario(s);
  r.play(pray, prayer);
  expect(() => r.play(build('0:P'))).toThrow(IllegalAction);
  expect(() => r.play(build('1:1:a'))).toThrow(IllegalAction);
  expect(() => r.play(build('0:1:a'))).toThrow(IllegalAction);
  r.play(build('0:2:b'));
  expect(localInfluence(r.state, 0, 3)).toEqual({
    priests: 2,
    altars: 1,
    influence: 8,
    present: true,
  });
  expect(r.state.players[0]).toMatchObject({
    placements: 3,
    followers: 2,
    crowds: 3,
    coins: 0,
  });
  expect(r.state.players[1].coins).toBe(5);
  expect(r.state.stack.at(-1)?.kind).toBe('trade');
  const again = structuredClone(r.state);
  again.players[0].coins = 5;
  expect(placeEffect(again, 0, 7)).toBeNull();
});

it('L7 et T06 · conversion du porteur, mise libérée, Autel seul avec Noviciats', () => {
  const s = game();
  grant(s, 0, 'P6');
  s.players[0].crowds = 3;
  place(s, '0:3:a', 9, 9);
  const r = scenario(s);
  r.play(pray, prayer, build('0:3:a'));
  expect(bank(r.state)).toBe(bank(s) + 14);
  expect(localInfluence(r.state, 0, 9)).toMatchObject({
    priests: 0,
    altars: 1,
    influence: 5,
  });
  r.play(end, pray, end, pass, pass);
  expect(r.state.lastWinner).toBe(0);
  expect(r.state.pieces['0:3:a'].zone).toEqual({ kind: 'altar', at: 9 });
});

it('L7 · quatre Pièces ou absence de jeton sur le plateau', () => {
  const s = game();
  expect(placeEffect(s, 0, 7)).toBeNull();
  s.players[0].coins = 4;
  place(s, '0:1:a', 7);
  expect(placeEffect(s, 0, 7)).toBeNull();
});

it('L7 · la Communauté peut construire après le refus du vainqueur', () => {
  const s = game();
  grant(s, 1, 'P3-07');
  place(s, '0:3:a', 7);
  place(s, '1:1:a', 7);
  const r = scenario(s);
  r.play(
    pray,
    end,
    pray,
    end,
    pass,
    pass,
    { kind: 'declineEffect' },
    accept,
    build('1:1:a'),
  );
  expect(r.state.players[1].coins).toBe(0);
  expect(r.state.pieces['1:1:a'].zone).toEqual({ kind: 'altar', at: 7 });
});
