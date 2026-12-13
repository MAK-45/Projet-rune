import { expect, test } from 'vitest';
import { Rng } from '../../src/lib/engine/rng';

test.each([0, 1])('D05 · xorshift32 avec seed %i', (seed) => {
  const rng = new Rng(seed);
  expect([rng.next(), rng.next(), rng.next()]).toEqual([
    270369, 67634689, 2647435461,
  ]);
  expect(new Rng(rng.state).next()).toBe(rng.next());
});
test('D05 · rejet de la portion incomplète du tirage', () => {
  const rng = new Rng(1);
  rng.next();
  rng.next();
  // La troisième sortie dépasse 2^31, la quatrième vaut 307599695.
  expect(rng.below(2 ** 31)).toBe(307599694);
  expect(rng.state).toBe(307599695);
});
test.each([0, -1, 0.5, 2 ** 32, NaN])(
  'borne invalide %s sans consommation',
  (bound) => {
    const rng = new Rng(1);
    expect(() => rng.below(bound)).toThrow(RangeError);
    expect(rng.state).toBe(1);
  },
);
test('les mélanges vides et unitaires ne consomment aucun tirage', () => {
  const rng = new Rng(0xffffffff);
  expect(rng.shuffle([])).toEqual([]);
  expect(rng.shuffle([1])).toEqual([1]);
  expect(rng.state).toBe(0xffffffff);
});
