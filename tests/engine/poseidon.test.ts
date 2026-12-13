import { expect, it } from 'vitest';
import {
  setup,
  verify,
  pick,
  ability,
  legal,
  act,
  engine,
} from './ability-fixtures';
import { deal } from './card-fixtures';
import { place, grant } from './fixtures';
it('PSE1 distingue Patriarche sans force et Autel', () => {
  const s = setup('Poseidon');
  s.players[1].followers = 0;
  s.pieces['0:4:a'].zone = { kind: 'ready' };
  expect(legal(s)).not.toContainEqual(ability('PSE1'));
  place(s, '1:P', 7);
  s.pieces['1:1:a'].zone = { kind: 'altar', at: 6 };
  expect(verify(s, 'PSE1', pick('0:4:a')).players[0].followers).toBe(3);
});
it('PSE2 INT01 reprend entre dons, puis Exilés et pioche uniques', () => {
  const s = setup('Poseidon');
  place(s, '2:1:a');
  grant(s, 0, 'P5');
  deal(s, 0, 'I6a');
  deal(s, 1, 'M1a');
  deal(s, 2, 'M2a');
  const p = act(s, ability('PSE2'), pick('I6a', 'card'), {
    kind: 'give',
    card: 'M1a',
  });
  expect(p.players[0].followers).toBe(0);
  const n = act(JSON.parse(JSON.stringify(p)), { kind: 'give', card: 'M2a' });
  expect(n.players[0]).toMatchObject({
    followers: 1,
    coins: 8,
    hand: ['M1a', 'M2a', s.piles.intrigue[0]],
  });
  expect(engine.getLegalActions(n)[0].actor).toBe(1);
  expect(n.piles.intrigue.at(-1)).toBe('I6a');
});
it('PSE3 impose les dons aux Lumières dès 15', () => {
  const s = setup('Poseidon', true);
  s.players[3].invocations = 1;
  s.players[0].followers = 7;
  s.supremacy = { owner: 0, sinceTurn: 1, spent: false };
  deal(s, 1, 'M1a');
  deal(s, 2, 'M2a');
  deal(s, 3, 'M3a');
  expect(legal(s)).not.toContainEqual(ability('PSE3'));
  s.players[0].followers = 8;
  const n = verify(
    s,
    'PSE3',
    pick('0:P'),
    { kind: 'give', card: 'M1a' },
    { kind: 'give', card: 'M2a' },
  );
  expect(n.players[0].hand).toEqual(['M1a', 'M2a']);
});
it('PSE4 exige un jeton et aucun Autel', () => {
  const s = setup('Poseidon', true);
  deal(s, 0, ...s.piles.miracle.slice(0, 3));
  expect(legal(s)).not.toContainEqual(ability('PSE4'));
  place(s, '0:2:a');
  const n = verify(
    s,
    'PSE4',
    ...s.players[0].hand.map((c) => pick(c, 'card')),
    pick('0:2:a'),
  );
  expect(n.pieces['0:2:a'].zone.kind).toBe('altar');
});
it('B09 PSE3 exige un donneur Lumière', () => {
  const s = setup('Poseidon', true);
  s.players[0].followers = 8;
  s.supremacy = { owner: 0, sinceTurn: 1, spent: false };
  expect(legal(s)).not.toContainEqual(ability('PSE3'));
  deal(s, 1, 'I1a');
  expect(legal(s)).toContainEqual(ability('PSE3'));
});
