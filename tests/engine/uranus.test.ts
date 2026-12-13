import { expect, it } from 'vitest';
import { setup, verify, pick, ability, legal } from './ability-fixtures';
import { place } from './fixtures';
import { deal } from './card-fixtures';
import { scoreContest } from '../../src/lib/engine/contest';
it.each([0, 6])('U1 C04 conserve la priorité de la mise %i', (stake) => {
  const s = setup('Uranus');
  place(s, '1:P', 7);
  place(s, '0:2:a');
  place(s, '3:2:a');
  place(s, '2:5:a', 6, stake);
  deal(s, 0, 'M1a', 'I1a');
  const n = verify(s, 'U1', pick('M1a', 'card'), pick('I1a', 'card'));
  expect(n.players[0].followers).toBe(3);
  expect(scoreContest(n).contest?.result?.winner).toBe(stake ? 2 : 3);
});
it('U2 exclut les Autels', () => {
  const s = setup('Uranus');
  s.players[0].coins = 7;
  place(s, '0:2:a');
  place(s, '1:1:a');
  s.pieces['0:1:a'].zone = { kind: 'altar', at: 6 };
  expect(verify(s, 'U2').players[0].hand).toHaveLength(3);
});
it('U3 sacrifie la valeur piochée', () => {
  const s = setup('Uranus', true);
  s.pieces['0:4:a'].zone = { kind: 'ready' };
  const n = verify(s, 'U3', pick('0:4:a'));
  expect(n.players[0].hand).toHaveLength(4);
  expect(n.pieces['0:4:a'].zone.kind).toBe('stock');
});
it('U4 INT04 exige neuf cartes et détruit uniquement ici', () => {
  const s = setup('Uranus', true);
  deal(s, 0, ...s.piles.miracle.slice(0, 8));
  expect(legal(s)).not.toContainEqual(ability('U4'));
  deal(s, 0, 'I1a');
  for (const id of ['0:1:a', '1:1:a', '2:1:a'])
    s.pieces[id].zone = { kind: 'altar', at: id.startsWith('2') ? 7 : 6 };
  const n = verify(s, 'U4', ...s.players[0].hand.map((c) => pick(c, 'card')));
  expect(n.players[0].crowds).toBe(2);
  expect([0, 1, 2].map((i) => n.pieces[i + ':1:a'].zone.kind)).toEqual([
    'stock',
    'stock',
    'altar',
  ]);
});
it.each(['U2', 'U3'])('B09 %s exige une pile non vide', (id) => {
  const s = setup('Uranus', id === 'U3');
  s.players[0].coins = 7;
  expect(legal(s)).toContainEqual(ability(id));
  deal(s, 1, ...s.piles[id === 'U3' ? 'intrigue' : 'miracle']);
  expect(legal(s)).not.toContainEqual(ability(id));
});
