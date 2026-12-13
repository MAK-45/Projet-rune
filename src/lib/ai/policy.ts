import { Rng } from '../engine/rng';
import type { Action, View } from '../engine';
import { scores } from './score';

export const levels = ['random', 'easy', 'standard', 'expert'] as const;
export type Level = (typeof levels)[number];

export function botSeed(seed: number, seat: number) {
  return (seed ^ Math.imul(2654435761, seat + 1)) >>> 0;
}

export function chooseAction(
  view: View,
  options: readonly Action[],
  level: Level,
  botRng: number,
) {
  if (
    !options.length ||
    options.some((o) => o.actor !== view.seat || o.revision !== view.revision)
  )
    throw new Error('Options absentes ou périmées');
  if (options.length === 1) return { action: options[0], botRng };
  const rng = new Rng(botRng);
  let pool = options;
  if (level !== 'random' && (level !== 'easy' || rng.below(4) !== 0)) {
    const values = scores(view, options, level === 'expert');
    const max = Math.max(...values);
    pool = options.filter((_, i) => values[i] === max);
    const stop = pool.find((o) =>
      ['pray', 'pass', 'endTrade', 'skipPrayer', 'declineEffect'].includes(
        o.decision.kind,
      ),
    );
    if (stop) pool = [stop];
  }
  const action = pool[pool.length === 1 ? 0 : rng.below(pool.length)];
  return { action, botRng: rng.state };
}
