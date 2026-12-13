import { expect, test } from 'vitest';
import { createGame } from '../../src/lib/engine/setup';
import type { Config, Rune } from '../../src/lib/engine/types';
import { config } from './fixtures';

test.each([2, 3, 4, 5])('D01 · matériel initial de %i joueurs', (count) => {
  const game = createGame(config(Array(count).fill('random')));
  expect(game).toMatchObject({
    revision: 0,
    turn: 1,
    supremacy: null,
    lastWinner: null,
    celebrating: null,
    contest: null,
    outcome: null,
  });
  expect(game.players).toHaveLength(count);
  expect(new Set(game.players.map((p) => p.rune)).size).toBe(count);
  expect(Object.keys(game.pieces)).toHaveLength(16 * count);
  for (const [i, p] of game.players.entries()) {
    expect(p).toMatchObject({
      coins: 5,
      followers: 2,
      crowds: 0,
      invocations: 0,
      prayed: false,
      placements: 0,
      hand: [],
      privileges: [],
    });
    const pieces = Object.values(game.pieces).filter((q) => q.seat === i);
    expect(
      pieces.filter((q) => q.zone.kind === 'ready').map((q) => q.value),
    ).toEqual(['patriarch', 1, 2, 3]);
    expect(
      pieces.filter((q) => q.zone.kind === 'stock').map((q) => q.value),
    ).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 4, 5, 5, 5]);
  }
  expect(JSON.parse(JSON.stringify(game))).toEqual(game);
});

const invalid: [string, (c: Config) => void, RegExp][] = [
  ['un siège', (c) => c.seats.pop(), /sièges/],
  ['six sièges', (c) => c.seats.push(...c.seats, ...c.seats), /sièges/],
  ['rune répétée', (c) => (c.seats[1].rune = 'Mercure'), /Rune répétée/],
  ['couleur répétée', (c) => (c.seats[1].color = 'red'), /Couleur répétée/],
  [
    'rune inconnue',
    (c) => Object.assign(c.seats[1], { rune: 'constructor' }),
    /Rune inconnue/,
  ],
  [
    'couleur inconnue',
    (c) => Object.assign(c.seats[1], { color: 'grey' }),
    /Couleur inconnue/,
  ],
  ['règles inconnues', (c) => (c.rules = 'inconnues'), /règles/],
  ['catalogue inconnu', (c) => (c.catalog = 'inconnu'), /Catalogue/],
];
test.each(invalid)(
  'D02 · refus de la configuration avec %s',
  (_, edit, error) => {
    const c = config();
    edit(c);
    expect(() => createGame(c)).toThrow(error);
  },
);
test.each([-1, 1.5, 2 ** 32, Infinity, NaN])(
  'D02 · seed %s refusée',
  (seed) => {
    expect(() => createGame({ ...config(), seed })).toThrow(/Seed/);
  },
);

const groups: [Rune[], number[]][] = [
  [
    ['Mercure', 'Mars'],
    [0, 1],
  ],
  [
    ['Minerve', 'Saturne', 'Fortuna'],
    [1, 2, 0],
  ],
  [
    ['Orcus', 'Poseidon', 'Saturne', 'Uranus'],
    [2, 3, 0, 1],
  ],
];
test.each(groups)(
  'D03 · premier joueur et sens horaire pour %j',
  (runes, queue) => {
    const state = createGame(config(runes));
    expect(state.first).toBe(queue[0]);
    expect(state.stack).toEqual([{ kind: 'intention', queue }]);
  },
);

test('D04–05 · ordre des pioches et trois Privilèges visibles, seed 1', () => {
  const { market, piles, rng } = createGame(config());
  expect(piles.miracle).toHaveLength(28);
  expect(piles.privilege).toHaveLength(30);
  expect(piles.intrigue).toHaveLength(44);
  expect(new Set([...market, ...Object.values(piles).flat()]).size).toBe(105);
  expect(market).toEqual(['P1-09', 'P4-08', 'P1-08']);
  expect(piles.miracle.slice(0, 5)).toEqual([
    'M2a',
    'M5b',
    'M7c',
    'M1b',
    'M2c',
  ]);
  expect(piles.privilege.slice(0, 2)).toEqual(['P3-08', 'P3-13']);
  expect(piles.intrigue.slice(0, 5)).toEqual([
    'I6b',
    'I11d',
    'I4b',
    'I11b',
    'I11c',
  ]);
  expect(rng).toBe(386250400);
});
test('D05 · choix fixes réservés avant tirage, parties indépendantes', () => {
  const c = config(['random', 'Mercure', 'random', 'Mars', 'random']);
  c.seats.forEach(Object.freeze);
  Object.freeze(c.seats);
  Object.freeze(c);
  const a = createGame(c);
  const b = createGame(c);
  expect(a).toEqual(b);
  expect(a.config).toEqual(c);
  expect(a.config.seats[0]).not.toBe(c.seats[0]);
  expect(a.players.map((p) => p.rune)).toEqual([
    'Minerve',
    'Mercure',
    'Uranus',
    'Mars',
    'Poseidon',
  ]);
  expect(a.market).toEqual(['P4-06', 'P2-05', 'P4-05']);
  expect(a.rng).toBe(4239004650);
  a.piles.miracle.pop();
  expect(b.piles.miracle).toHaveLength(28);
});
test('D05 · zéro équivaut à un sans modifier la seed enregistrée', () => {
  const zero = createGame({ ...config(), seed: 0 });
  expect(zero.config.seed).toBe(0);
  expect({ ...zero, config: config() }).toEqual(createGame(config()));
});
