import { expect, it } from 'vitest';
import { config, simulate } from '../../scripts/simulate';
import { replay } from '../../scripts/replay';
import type { chooseAction } from '../../src/lib/ai/policy';

it.each([1, 2, 3, 4])(
  'SIM01 D06 termine et rejoue la seed %i',
  (seed) => {
    const { trace, result } = simulate(config(seed, seed + 1));
    expect(result.error).toBeUndefined();
    expect(result.outcome).not.toBeNull();
    expect(replay(JSON.parse(JSON.stringify(trace)))).toEqual(trace.state);
  },
  60000,
);
const passive: typeof chooseAction = (_, options, level, botRng) => ({
  action: options.find((o) => ['pray', 'endTrade'].includes(o.decision.kind))!,
  botRng,
});
it.each([
  { turns: 3, actions: 100 },
  { turns: 200, actions: 2 },
])('SIM02 signale les limites et préserve le dernier état valide', (limits) => {
  const { trace, result } = simulate(config(1, 2), 'standard', limits, passive);
  expect(result.error).toMatch(/Budget/);
  expect(result.outcome).toBeNull();
  expect(replay(trace)).toEqual(trace.state);
  if (limits.turns === 3) {
    expect(result.repeated).toBe(3);
    expect(result.turns).toBe(3);
  }
  trace.hashes[0] = 'altéré';
  expect(() => replay(trace)).toThrow('Divergence');
});
it('SIM02 conserve la décision rejetée sans l’ajouter au journal', () => {
  const { trace, result } = simulate(
    config(1, 2),
    'standard',
    undefined,
    (_, options, level, botRng) => ({
      action: { ...options[0], revision: 99 },
      botRng,
    }),
  );
  expect(result.error).toMatch(/interdite/);
  expect(trace.pending?.revision).toBe(99);
  expect(trace.actions).toHaveLength(0);
  expect(() => replay(trace)).toThrow();
});
