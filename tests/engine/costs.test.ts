import { expect, it } from 'vitest';
import { selectionDecisions } from '../../src/lib/engine/actions';
import { discardPlan, payCost } from '../../src/lib/engine/costs';
import { playableCard } from '../../src/lib/engine/cards';
import { patriarchStrength } from '../../src/lib/engine/influence';
import { drawCards, gain } from '../../src/lib/engine/resources';
import { deal } from './card-fixtures';
import { game, grant, frozen, checked } from './fixtures';

it('SUP · défausser la Suprématie et Exilés retire huit points avant le gain distinct', () => {
  const s = game();
  s.supremacy = { owner: 0, sinceTurn: 1, spent: true };
  grant(s, 0, 'P5');
  expect(patriarchStrength(s, 0)).toBe(10);
  const paid = checked(
    payCost(frozen(s), 0, { discard: 2 }, { cards: ['SUP', 'P5'] }),
  );
  expect(paid.supremacy).toBeNull();
  expect(paid.piles.privilege.at(-1)).toBe('P5');
  expect(patriarchStrength(paid, 0)).toBe(2);
  expect(patriarchStrength(checked(gain(paid, 0, 'followers', 1)), 0)).toBe(3);
});
it('Défausse mixte ordonnée, sans passif, puis pioche par le dessous', () => {
  const s = game();
  grant(s, 0, 'P5');
  grant(s, 0, 'P7');
  grant(s, 0, 'P2-04');
  deal(s, 0, 'I1c', 'M1b', 'I7d', 'M7a');
  const cards = ['M7a', 'I7d', 'P2-04', 'M1b', 'I1c'];
  const paid = checked(
    payCost(frozen(s), 0, { coins: 2, followers: 1, discard: 5 }, { cards }),
  );
  expect(paid.players[0]).toMatchObject({
    hand: [],
    followers: 1,
    coins: 3,
    privileges: ['P5', 'P7'],
  });
  expect(paid.piles.miracle.slice(-2)).toEqual(['M7a', 'M1b']);
  expect(paid.piles.intrigue.slice(-2)).toEqual(['I7d', 'I1c']);
  expect(paid.piles.privilege.at(-1)).toBe('P2-04');
  const drawn = checked(drawCards(paid, 0, 'miracle', 2, 'bottom'));
  expect(drawn.players[0].hand).toEqual(['M1b', 'M7a']);
  expect(drawn.piles.miracle).toEqual(s.piles.miracle);
});
it('Coûts atomiques · refus des doublons, cartes adverses et soldes insuffisants', () => {
  const s = game();
  deal(s, 0, 'I1c', 'M1b');
  grant(s, 1, 'P7');
  const snapshot = structuredClone(s);
  for (const cards of [
    ['I1c'],
    ['I1c', 'I1c'],
    ['I1c', 'P7'],
    ['I1c', 'SUP'],
    ['M1b', 'I1c', 'M2c'],
  ]) {
    expect(
      payCost(frozen(s), 0, { coins: 5, discard: 2 }, { cards }),
    ).toBeNull();
  }
  expect(
    payCost(s, 0, { coins: 6, discard: 1 }, { cards: ['I1c'] }),
  ).toBeNull();
  expect(payCost(s, 0, { coins: 5, followers: 3 })).toBeNull();
  expect(s).toEqual(snapshot);
});
it('Rituel et sacrifice évalués après les autres paiements, sans mutation partielle', () => {
  const s = game();
  grant(s, 0, 'P5');
  const cost = {
    piece: { kind: 'ritual', threshold: 3, mode: 'exact' },
  } as const;
  expect(
    payCost(
      frozen(s),
      0,
      { ...cost, discard: 1 },
      { cards: ['P5'], piece: '0:P' },
    ),
  ).toBeNull();
  expect(
    checked(payCost(s, 0, cost, { piece: '0:P' })).pieces['0:P'].zone.kind,
  ).toBe('ritual');
  expect(
    payCost(
      s,
      0,
      { piece: { ...cost.piece, patriarchOnly: true } },
      { piece: '0:3:a' },
    ),
  ).toBeNull();
  const sacrifice = {
    coins: 5,
    piece: { kind: 'sacrifice', minimum: 2, maximum: 2 },
  } as const;
  for (const piece of ['0:P', '0:1:a', '0:3:a', '0:2:b', '1:2:a'])
    expect(payCost(s, 0, sacrifice, { piece })).toBeNull();
  const paid = checked(payCost(s, 0, sacrifice, { piece: '0:2:a' }));
  expect(paid.pieces['0:2:a'].zone.kind).toBe('stock');
  expect(paid.players[0].coins).toBe(0);
});
it('Duplicité · réserver une autre carte scellée après la défausse et le paiement', () => {
  const s = game();
  deal(s, 1, 'I4c', 'M1a');
  const plan = discardPlan(s, 1, 1, ['I4c']);
  expect(selectionDecisions(plan, [])).toEqual([
    { kind: 'pick', choice: { field: 'card', value: 'M1a' } },
  ]);
  const paid = checked(
    payCost(frozen(s), 1, { coins: 3, discard: 1 }, { cards: ['M1a'] }),
  );
  expect(paid.players[1].coins).toBe(2);
  expect(playableCard(paid, 1, 'I4c')).toBeNull();
  expect(playableCard(paid, 1, 'I4c', 'duplicity')?.id).toBe('I4c');
  expect(playableCard(s, 1, 'M1a', 'duplicity')).toBeNull();
  expect(selectionDecisions(discardPlan(paid, 1, 1, ['I4c']), [])).toEqual([]);
});

it('Défausse de neuf cartes · choix successifs sans permutation ni débit intermédiaire', () => {
  const s = game();
  const ids = s.piles.miracle.slice(0, 9);
  deal(s, 0, ...ids);
  const plan = discardPlan(frozen(s), 0, 9);
  const order = ids.slice().reverse();
  const choices = order.map((value) => ({ field: 'card' as const, value }));
  for (let i = 0; i < 9; i++) {
    const options = selectionDecisions(plan, choices.slice(0, i));
    expect(options).toHaveLength(9 - i);
    expect(options).toContainEqual({ kind: 'pick', choice: choices[i] });
  }
  expect(s.players[0].hand).toEqual(ids);
  const paid = checked(payCost(s, 0, { discard: 9 }, { cards: order }));
  expect(paid.piles.miracle.slice(-9)).toEqual(order);
  expect(paid.players[0].hand).toEqual([]);
});
