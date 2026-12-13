import type { Color, Config, Rune } from '../../src/lib/engine/types';

const colors: Color[] = ['red', 'blue', 'yellow', 'green', 'black'];

export function config(
  runes: (Rune | 'random')[] = ['Mercure', 'Mars'],
): Config {
  return {
    seed: 1,
    rules: 'prototype-1',
    catalog: 'prototype-1',
    seats: runes.map((rune, i) => ({ color: colors[i], rune })),
  };
}
