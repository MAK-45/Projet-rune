import { expect, test } from 'vitest';
import {
  available,
  bank,
  distributeCoins,
  gain,
  lose,
  pay,
} from '../../src/lib/engine/resources';
import { createGame } from '../../src/lib/engine/setup';
import { checked, config, frozen, game } from './fixtures';

test('T08 · gain plafonné, gain sans bénéfice refusé', () => {
  const s = game();
  s.players[0].followers = 8;
  const full = checked(gain(frozen(s), 0, 'followers', 3));
  expect(full.players[0].followers).toBe(9);
  expect(gain(full, 0, 'followers', 3)).toBeNull();
  expect(available(full, 1, 'followers')).toBe(7);
});

test('T08 · un coût insuffisant échoue et une perte imposée se limite au solde', () => {
  const s = game();
  s.players[0].followers = 1;
  expect(pay(frozen(s), 0, 'followers', 2)).toBeNull();
  expect(checked(pay(s, 0, 'followers', 1)).players[0].followers).toBe(0);
  const empty = checked(lose(s, 0, 'followers', 2));
  expect(empty.players[0].followers).toBe(0);
  expect(lose(empty, 0, 'followers', 1)).toBe(empty);
});

test.each([0, 1] as const)(
  'T09 · dernière Pièce distribuée dans l’ordre du PJ %i',
  (first) => {
    const s = game();
    s.first = first;
    s.players[0].coins = 94;
    expect(bank(s)).toBe(1);
    const result = checked(distributeCoins(frozen(s), [1, 0], 2));
    expect(result.players.map((p) => p.coins)).toEqual(
      first === 0 ? [95, 5] : [94, 6],
    );
    expect(bank(result)).toBe(0);
    expect(gain(result, 1, 'coins', 5)).toBeNull();
    expect(checked(pay(result, 1, 'coins', 5)).players[1].coins).toBe(first);
  },
);

test.each([2, 4])(
  'T10 · un gain de Foule coûtant %i Fidèles exige du stock',
  (cost) => {
    const s = createGame(
      config(['Mercure', 'Mars', 'Saturne', 'Fortuna', 'Orcus']),
    );
    s.players[0].followers = 4;
    s.players.forEach((p, i) => (p.crowds = i === 0 ? 4 : 3));
    function collect(state: typeof s) {
      const paid = pay(state, 0, 'followers', cost);
      return paid && gain(paid, 0, 'crowds', 1);
    }
    expect(collect(frozen(s))).toBeNull();
    expect(s.players[0].followers).toBe(4);
    const freed = checked(lose(s, 4, 'crowds', 1));
    expect(gain(freed, 0, 'crowds', 2)).toBeNull();
    const result = checked(collect(freed));
    expect(result.players[0]).toMatchObject({ followers: 4 - cost, crowds: 5 });
    expect(available(result, 0, 'crowds')).toBe(0);
  },
);
