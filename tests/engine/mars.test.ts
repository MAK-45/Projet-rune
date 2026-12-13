import { expect, it } from 'vitest';
import { setup, verify, pick, ability, legal, act } from './ability-fixtures';
import { deal } from './card-fixtures';
import { place } from './fixtures';
it('MARS1 INT04 réserve la seule carte scellée et paie une fois', () => {
  const s = setup('Mars');
  s.players[0].coins = 3;
  deal(s, 0, 'M1a', 'I4c');
  expect(legal(act(structuredClone(s), ability('MARS1')))).toEqual([
    pick('M1a', 'card'),
  ]);
  const n = verify(s, 'MARS1', pick('M1a', 'card'), pick('I4c', 'card'));
  expect(n.players[0]).toMatchObject({ coins: 0, hand: [] });
  expect(n.players[1].followers).toBe(0);
});
it.each([0, 2, 4])('MARS2 rend au plus trois des %i jetons', (count) => {
  const s = setup('Mars');
  const ids = ['0:1:a', '0:2:a', '0:4:a', '0:5:a'];
  ids.forEach(
    (p, i) => (s.pieces[p].zone = { kind: i < count ? 'ready' : 'stock' }),
  );
  const n = verify(
    s,
    'MARS2',
    pick('0:3:a'),
    ...ids.slice(0, Math.min(count, 3)).map((p) => pick(p)),
  );
  expect(n.pieces['0:P'].zone.kind).toBe('ready');
  expect(n.pieces['0:3:a'].zone.kind).toBe('ritual');
  expect(
    Object.values(n.pieces).some(
      (p) => p.value === 5 && p.zone.kind === 'board',
    ),
  ).toBe(true);
});
it('MARS3 frappe aussi Mars et les Autels', () => {
  const s = setup('Mars', true);
  place(s, '0:P');
  s.pieces['2:1:a'].zone = { kind: 'altar', at: 6 };
  s.players.forEach((p) => (p.crowds = 1));
  deal(s, 0, ...s.piles.miracle.slice(0, 3));
  expect(
    verify(
      s,
      'MARS3',
      ...s.players[0].hand.map((c) => pick(c, 'card')),
    ).players.map((p) => p.crowds),
  ).toEqual([0, 0, 0, 1]);
});
it('MARS4 diffère le Rituel et pioche après le Miracle', () => {
  const s = setup('Mars', true);
  s.pieces['0:5:a'].zone = { kind: 'ready' };
  place(s, '0:P');
  deal(s, 0, 'M4a');
  const p = act(s, ability('MARS4'), pick('0:5:a'), pick('M4a', 'card'));
  expect(p.pieces).toEqual(s.pieces);
  const n = act(p, pick('0:P'));
  expect(n.players[0].hand).toEqual(s.piles.miracle.slice(0, 2));
  expect(n.players[0].coins).toBe(12);
});
it('B09 MARS3 exige une présence même sans Foule', () => {
  const s = setup('Mars', true);
  deal(s, 0, ...s.piles.miracle.slice(0, 3));
  place(s, '1:P', 7);
  expect(legal(s)).not.toContainEqual(ability('MARS3'));
  place(s, '1:P');
  expect(legal(s)).toContainEqual(ability('MARS3'));
});
