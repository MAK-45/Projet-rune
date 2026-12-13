import { expect, test } from 'vitest';
import { getCatalog } from '../../src/lib/engine/catalog';
import type { Rune } from '../../src/lib/engine/types';

const catalog = getCatalog('prototype-1');
const { power, places, miracles, intrigues, privileges, supremacy } = catalog;

test('le catalogue est immuable et refuse une version inconnue', () => {
  expect(catalog.version).toBe('prototype-1');
  expect(() => getCatalog('prototype-2')).toThrow(RangeError);
  function checkFrozen(value: unknown) {
    if (value === null || typeof value !== 'object') return;
    expect(Object.isFrozen(value)).toBe(true);
    Object.values(value).forEach(checkFrozen);
  }
  checkFrozen(catalog);
});

test('D03 · les huit runes ont seize puissances distinctes', () => {
  const values = Object.entries(power).map(([name, { light, dark }]) => [
    name,
    light,
    dark,
  ]);
  expect(values).toEqual([
    ['Saturne', 21, 23],
    ['Mercure', 20, 22],
    ['Poseidon', 19, 27],
    ['Fortuna', 18, 24],
    ['Orcus', 17, 29],
    ['Mars', 16, 28],
    ['Uranus', 15, 25],
    ['Minerve', 14, 26],
  ]);
  expect(new Set(Object.values(power).flatMap(Object.values)).size).toBe(16);
});

const compositions: [Rune[], Rune][] = [
  [['Mercure', 'Mars'], 'Mercure'],
  [['Minerve', 'Saturne', 'Fortuna'], 'Saturne'],
  [['Orcus', 'Poseidon', 'Saturne', 'Uranus'], 'Saturne'],
];
test.each(compositions)(
  'D03 · puissance maximale en Lumière pour %j',
  (runes, first) => {
    expect(power[first].light).toBe(
      Math.max(...runes.map((r) => power[r].light)),
    );
  },
);

test('R05 · seuils et Aumônes des treize Lieux, Prière impossible dès L10', () => {
  expect(
    Object.entries(places).map(([id, p]) => [
      Number(id),
      p.minFollowers,
      p.minCrowds,
      p.alms,
    ]),
  ).toEqual([
    [1, 0, 1, 1],
    [2, 0, 1, 1],
    [3, 0, 1, 1],
    [4, 2, 2, 2],
    [5, 2, 2, 2],
    [6, 2, 2, 2],
    [7, 3, 3, 2],
    [8, 3, 3, 2],
    [9, 3, 3, 2],
    [10, 5, null, 3],
    [11, 5, null, 3],
    [12, 7, null, 3],
    [13, 7, null, 3],
  ]);
});

test('D04 · 105 cartes distinctes et Suprématie séparée', () => {
  expect([miracles.length, intrigues.length, privileges.length]).toEqual([
    28, 44, 33,
  ]);
  expect(
    new Set(
      [...miracles, ...intrigues, ...privileges, supremacy].map((c) => c.id),
    ).size,
  ).toBe(106);
  expect(supremacy).toMatchObject({ id: 'SUP', bonus: 7 });
});

const prices = [5, 11, 15, 8, 10, 4, 13, 7, 9, 6, 12];
test.each(['a', 'b', 'c', 'd'])(
  'D04 · exemplaires %s des dix-huit effets secrets',
  (copy) => {
    const sealed = copy === 'c' || copy === 'd';
    for (let n = 1; n <= 7; n++) {
      expect(miracles.find((c) => c.id === 'M' + n + copy)).toMatchObject({
        family: 'miracle',
        effect: 'M' + n,
        sealed,
      });
    }
    prices.forEach((sale, index) => {
      const effect = 'I' + (index + 1);
      expect(intrigues.find((c) => c.id === effect + copy)).toMatchObject({
        family: 'intrigue',
        effect,
        sealed,
        sale,
      });
    });
  },
);

test('D04 · faces provisoires de Renforcer et Gain', () => {
  expect(
    miracles
      .filter((c) => c.effect === 'M3')
      .map((c) => [c.id, c.boost, c.provisional]),
  ).toEqual([
    ['M3a', 2, true],
    ['M3b', 7, true],
    ['M3c', 2, true],
    ['M3d', 7, true],
  ]);
  expect(
    miracles
      .filter((c) => c.effect === 'M7')
      .map((c) => [c.id, c.followers, c.coins, c.provisional]),
  ).toEqual([
    ['M7a', 1, 4, true],
    ['M7b', 2, 7, true],
    ['M7c', 1, 4, true],
    ['M7d', 2, 7, true],
  ]);
});

test('D04 · prix et bonus des 33 Privilèges, hypothèses marquées par †', () => {
  expect(catalog.provisionalPrivilegeDistribution).toBe(true);
  const rows = privileges.map(({ id, price, bonus, provisional }) => {
    const mark = (key: 'price' | 'bonus') =>
      provisional.includes(key) ? '†' : '';
    return id + ' ' + price + mark('price') + '/' + bonus + mark('bonus');
  });
  expect(rows).toEqual([
    'P1-07 12†/1†',
    'P1-08 12†/1†',
    'P1-09 12†/1†',
    'P1-10 12†/1†',
    'P1-11 14/2',
    'P1-12 12†/1†',
    'P1-13 13/1†',
    'P2-04 11/1',
    'P2-05 12†/2',
    'P2-06 13†/3†',
    'P3-01 10/1†',
    'P3-02 12†/1†',
    'P3-03 12†/1†',
    'P3-05 12†/1†',
    'P3-06 12†/1†',
    'P3-07 12†/1†',
    'P3-08 12†/1†',
    'P3-09 12†/1†',
    'P3-10 12†/1†',
    'P3-11 12†/1†',
    'P3-12 12†/1†',
    'P3-13 13/1',
    'P4-01 9/2',
    'P4-02 12†/2',
    'P4-03 10†/1†',
    'P4-04 10†/1†',
    'P4-05 10†/1†',
    'P4-06 10†/1†',
    'P4-07 10†/1†',
    'P4-08 10†/1†',
    'P5 11/1',
    'P6 12/2',
    'P7 13/2',
  ]);
});

test('D04 · Lieux et rangs des Privilèges, sans Communauté au Forum', () => {
  for (const card of privileges) {
    expect(card.family).toBe('privilege');
    expect(card.effect).toBe(card.id.split('-')[0]);
    if ('place' in card) expect(card.place).toBe(Number(card.id.slice(-2)));
    if ('rank' in card) expect(card.rank).toBe(Number(card.id.slice(-2)));
  }
  const tithes = privileges.filter((c) => c.effect === 'P4');
  expect(tithes.map((c) => c.places)).toEqual([
    [4, 5, 6],
    [12, 13],
    [1, 2],
    [2, 3],
    [3, 4],
    [7, 8],
    [9, 10],
    [10, 11],
  ]);
  expect(
    tithes.filter((c) => !c.provisional.includes('places')).map((c) => c.id),
  ).toEqual(['P4-02']);
});
