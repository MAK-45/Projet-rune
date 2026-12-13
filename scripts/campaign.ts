import { getCatalog } from '../src/lib/engine/catalog';
import type { Rune } from '../src/lib/engine/types';
import { levels, type Level } from '../src/lib/ai/policy';
import { config, run } from './simulate';
import { createGame } from '../src/lib/engine';

export function duels(seed: number) {
  const runes = Object.keys(getCatalog('prototype-1').power) as Rune[];
  return runes.flatMap((a, i) =>
    runes.slice(i + 1).flatMap((b) =>
      [
        [a, b],
        [b, a],
      ].map((pair) => ({
        config: config(seed, 2, pair),
        level: 'standard' as Level,
      })),
    ),
  );
}

export function profiles(seed: number) {
  return [2, 3, 4, 5].flatMap((count) => {
    const runes = createGame(config(seed, count)).players.map((p) => p.rune);
    const orders = new Set<string>();
    for (const lineup of [runes, [...runes].reverse()]) {
      for (let i = 0; i < count; i++)
        orders.add([...lineup.slice(i), ...lineup.slice(0, i)].join(','));
    }
    return levels.flatMap((level) =>
      [...orders].map((order) => ({
        config: config(seed, count, order.split(',') as Rune[]),
        level,
      })),
    );
  });
}
if (import.meta.main) run([...duels(1), ...profiles(1)]);
