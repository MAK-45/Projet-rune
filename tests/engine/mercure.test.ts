import { expect, it } from 'vitest';
import { setup, verify, pick, ability, legal, act } from './ability-fixtures';
import { grant, place } from './fixtures';
import { deal } from './card-fixtures';

it('E1 améliore en avançant et libère la mise', () => {
  const s = setup('Mercure');
  s.players[0].coins = 6;
  place(s, '0:4:a', 6, 6);
  const n = verify(s, 'E1', pick('0:4:a'));
  expect(n.pieces['0:5:a'].zone).toMatchObject({ at: 7, stake: 0 });
  expect(n.players[0].coins).toBe(0);
});
it('B08 E2 ne peut révéler que la défausse si la pile est vide', () => {
  const s = setup('Mercure');
  s.players[0].coins = 2;
  deal(s, 0, 'M1a', 'I1a');
  deal(s, 1, ...s.piles.intrigue);
  expect(legal(act(structuredClone(s), ability('E2')))).toEqual([
    pick('I1a', 'card'),
  ]);
  const n = verify(s, 'E2', pick('I1a', 'card'));
  expect(n.players[0].coins).toBe(5);
  expect(n.piles.intrigue).toEqual(['I1a']);
});
it('E3 prend au plus sept Pièces par Lumière', () => {
  const s = setup('Mercure', true);
  s.players[3].invocations = 1;
  s.players[1].coins = 4;
  s.players[2].coins = 9;
  expect(verify(s, 'E3').players.map((p) => p.coins)).toEqual([16, 0, 2, 5]);
});
it('E4 exige quinze Pièces', () => {
  const s = setup('Mercure', true);
  expect(legal(s)).not.toContainEqual(ability('E4'));
  s.players[0].coins = 15;
  expect(verify(s, 'E4').players[0]).toMatchObject({
    crowds: 1,
    coins: 0,
    hand: s.piles.miracle.slice(0, 2),
  });
});
it('E2 révèle sans jouer, sans déclencher Exilés ni Complot', () => {
  const s = setup('Mercure');
  s.players[0].coins = 2;
  grant(s, 0, 'P5');
  deal(s, 0, 'M1a');
  s.piles.intrigue = ['I3a', ...s.piles.intrigue.filter((c) => c !== 'I3a')];
  const n = verify(s, 'E2', pick('M1a', 'card'));
  expect(n.players[0]).toMatchObject({ followers: 2, coins: 15 });
  expect(n.piles.intrigue.at(-1)).toBe('I3a');
});
it('B09 Raid exige un adversaire Lumière solvable', () => {
  const s = setup('Mercure', true);
  s.players.slice(1).forEach((p) => (p.coins = 0));
  expect(legal(s)).not.toContainEqual(ability('E3'));
});
