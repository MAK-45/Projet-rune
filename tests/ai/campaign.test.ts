import { it, expect } from 'vitest';
import { duels, profiles } from '../../scripts/campaign';
import { report } from '../../scripts/report';
import { config, simulate } from '../../scripts/simulate';
import { levels } from '../../src/lib/ai/policy';

it('SIM03 les 28 paires jouent dans les deux sens à seed constante', () => {
  const games = duels(1);
  const pairs = games.map((g) => g.config.seats.map((s) => s.rune));
  expect(new Set(pairs.map((p) => p.join('/'))).size).toBe(56);
  for (const [a, b] of pairs) expect(pairs).toContainEqual([b, a]);
  expect(games.every((g) => g.config.seed === 1)).toBe(true);
});
it('SIM03 chaque profil couvre tous les effectifs et les rotations inversées', () => {
  const games = profiles(1);
  for (const level of levels)
    for (const count of [2, 3, 4, 5]) {
      const rows = games
        .filter((g) => g.level === level && g.config.seats.length === count)
        .map((g) => g.config.seats.map((s) => s.rune));
      expect(rows.length).toBe(count === 2 ? 2 : count * 2);
      for (const row of rows) {
        expect(rows).toContainEqual(row.toReversed());
        expect(rows).toContainEqual([...row.slice(1), row[0]]);
      }
    }
});
it('SIM03 conserve les échecs et compte une double victoire une fois', () => {
  const { result } = simulate(config(1, 2), 'standard', {
    turns: 1,
    actions: 1,
  });
  const won = {
    ...result,
    error: undefined,
    outcome: {
      winner: 0 as const,
      ways: ['altars', 'crowds'] as ('altars' | 'crowds')[],
    },
  };
  const data = report([result, won]);
  expect(data.total).toMatchObject({
    started: 2,
    finished: 1,
    errors: 1,
    ways: { 'altars+crowds': 1 },
  });
  expect(data.games).toHaveLength(2);
  expect(data.byCount['standard-2'].errors).toBe(1);
});
it('SIM01 seed 10 sort de la boucle des Taudis', () => {
  const { result } = simulate(config(10, 3));
  expect(result.error).toBeUndefined();
  expect(result.outcome).not.toBeNull();
}, 60000);
