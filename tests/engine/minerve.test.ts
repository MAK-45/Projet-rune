import { expect, it } from 'vitest';
import { setup, verify, pick, ability, legal, act } from './ability-fixtures';
import { deal } from './card-fixtures';
import { place } from './fixtures';
it.each([1, 2, 3, 4, 5])('N1 ordonne pour %i Fidèles', (value) => {
  const s = setup('Minerve');
  s.players[0].followers = value;
  const n = verify(s, 'N1', {
    kind: 'pick',
    choice: { field: 'amount', value },
  });
  expect(n.players[0].followers).toBe(0);
  expect(
    Object.values(n.pieces).some(
      (p) => p.seat === 0 && p.value === value && p.zone.kind === 'board',
    ),
  ).toBe(true);
});
it('N2 avance le Patriarche et rend une Pièce', () => {
  const s = setup('Minerve');
  place(s, '0:P');
  const n = verify(s, 'N2', pick('0:3:a'), pick('0:P'));
  expect(n.pieces['0:P'].zone).toMatchObject({ at: 7 });
  expect(n.players[0].coins).toBe(6);
});
it.each([4, 5])('N3 INT04 engage %i Prêtres au dernier choix', (count) => {
  const s = setup('Minerve', true);
  deal(s, 0, 'M1a', 'M1b');
  s.pieces['0:4:a'].zone = { kind: 'ready' };
  const p = act(
    s,
    ability('N3'),
    pick('M1a', 'card'),
    pick('M1b', 'card'),
    ...['0:1:a', '0:2:a', '0:3:a', '0:4:a', '0:P']
      .slice(0, count)
      .map((c) => pick(c)),
  );
  expect(p.players).toEqual(s.players);
  expect(legal(p)).not.toContainEqual(pick('0:1:a'));
  const n = act(p, { kind: 'finishSelection' });
  expect(n.players[0]).toMatchObject({ coins: 3, hand: [] });
  expect(
    Object.values(n.pieces).filter(
      (p) => p.seat === 0 && p.zone.kind === 'board',
    ),
  ).toHaveLength(count);
});
it('N4 prend dans les trois piles et préserve le marché', () => {
  const s = setup('Minerve', true);
  const n = verify(s, 'N4', pick('0:3:a'));
  expect(n.players[0]).toMatchObject({
    coins: 8,
    hand: [s.piles.intrigue[0], s.piles.miracle[0]],
    privileges: [s.piles.privilege[0]],
  });
  expect(n.market).toEqual(s.market);
});
