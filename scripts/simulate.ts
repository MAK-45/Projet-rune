import { writeReport } from './report';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { parseArgs } from 'node:util';
import {
  botSeed,
  chooseAction,
  levels,
  type Level,
} from '../src/lib/ai/policy';
import {
  createGame,
  engine,
  viewFor,
  type Config,
  type GameState,
} from '../src/lib/engine';
import { currentActor } from '../src/lib/engine/frames';
import { assertInvariants } from '../src/lib/engine/invariants';
import { bank } from '../src/lib/engine/resources';
import type { Rune } from '../src/lib/engine/types';
import { digest, replay, version, type Trace } from './replay';

const colors = ['red', 'yellow', 'green', 'blue', 'black'] as const;
export function config(seed: number, count: number, runes?: Rune[]): Config {
  if (!Number.isInteger(count) || count < 2 || count > 5)
    throw new RangeError('Effectif invalide');
  return {
    seed,
    rules: 'prototype-1',
    catalog: 'prototype-1',
    seats: colors
      .slice(0, count)
      .map((color, i) => ({ color, rune: runes?.[i] ?? 'random' })),
  };
}
function progress(s: GameState) {
  const rows = s.players.map((p) => [p.crowds, p.invocations, 0]);
  for (const p of Object.values(s.pieces))
    if (p.zone.kind === 'altar') rows[p.seat][2]++;
  return rows.flat();
}
function cycleKey(state: GameState) {
  const crown = state.supremacy;
  return digest({
    ...state,
    turn: 0,
    revision: 0,
    supremacy: crown && {
      ...crown,
      sinceTurn: Number(crown.sinceTurn < state.turn),
    },
  });
}
export function simulate(
  config: Config,
  level: Level = 'standard',
  limits = { turns: 200, actions: 50000 },
  decide = chooseAction,
) {
  let state = createGame(config);
  const streams = config.seats.map((_, i) => botSeed(config.seed, i));
  const trace: Trace = {
    config,
    version,
    policy: level + '-v2',
    limits,
    streams: [...streams],
    actions: [],
    hashes: [],
    state,
  };
  const seen = new Set([cycleKey(state)]);
  const zero = streams.map(() => 0);
  const shortages = {
    coins: 0,
    crowds: 0,
    miracle: 0,
    intrigue: 0,
    privilege: 0,
  };
  let prev = progress(state),
    passes = 0,
    stalled = 0,
    repeated = 0,
    turns = 0;
  let firstCrowd: { turn: number; seat: number } | null = null;
  const flips: { turn: number; seat: number }[] = [];
  const first = state.first;
  const runes = state.players.map((p) => p.rune);
  try {
    while (!state.outcome) {
      if (turns >= limits.turns) throw new Error('Budget de tours dépassé');
      if (state.revision >= limits.actions)
        throw new Error('Budget de décisions dépassé');
      const actor = currentActor(state.stack.at(-1)!);
      if (actor === undefined) throw new Error('Décideur absent');
      const view = viewFor(state, actor);
      const { action, botRng } = decide(
        view,
        view.options,
        level,
        streams[actor],
      );
      streams[actor] = botRng;
      trace.pending = action;
      const next = engine.applyAction(state, action);
      if (next.revision !== state.revision + 1)
        throw new Error('Révision incorrecte');
      assertInvariants(next);
      trace.actions.push(action);
      trace.hashes.push(digest(next));
      trace.state = next;
      delete trace.pending;
      if (action.decision.kind === 'pass') passes++;
      for (const [i, p] of next.players.entries()) {
        if (p.crowds && !firstCrowd) firstCrowd = { turn: state.turn, seat: i };
        if (p.invocations && !state.players[i].invocations)
          flips.push({ turn: state.turn, seat: i });
      }
      if (next.outcome || next.turn !== state.turn) {
        turns++;
        const values = progress(next);
        if (!values.some((v, i) => v > prev[i])) stalled++;
        prev = values;
        next.players.forEach((p, i) => {
          if (!p.followers) zero[i]++;
        });
        if (!bank(next)) shortages.coins++;
        if (next.players.reduce((sum, p) => sum + p.crowds, 0) === 16)
          shortages.crowds++;
        for (const f of ['miracle', 'intrigue', 'privilege'] as const)
          if (!next.piles[f].length) shortages[f]++;
        if (!next.outcome) {
          const key = cycleKey(next);
          if (seen.has(key)) repeated++;
          seen.add(key);
        }
      }
      state = next;
    }
  } catch (e) {
    trace.error = e instanceof Error ? e.message : String(e);
  }
  try {
    replay(trace);
  } catch (e) {
    trace.error = 'Rejeu : ' + String(e);
  }
  const result = {
    seed: config.seed,
    level,
    players: runes.length,
    runes,
    first,
    turns,
    actions: trace.actions.length,
    passes,
    stalled,
    zero,
    firstCrowd,
    flips,
    shortages,
    repeated,
    outcome: state.outcome,
    error: trace.error,
  };
  return { trace, result };
}
export type Result = ReturnType<typeof simulate>['result'];
export function run(games: { config: Config; level: Level }[]) {
  mkdirSync('artifacts/sim', { recursive: true, mode: 0o700 });
  const dir = mkdtempSync('artifacts/sim/run-');
  const results = games.map(({ config, level }, i) => {
    const { trace, result } = simulate(config, level);
    writeFileSync(dir + '/' + i + '.json', JSON.stringify(trace), {
      mode: 0o600,
    });
    if (result.error || !result.outcome) process.exitCode = 1;
    console.log(
      i,
      level,
      result.seed,
      result.players,
      result.turns,
      result.error ?? result.outcome?.ways,
    );
    return result;
  });
  writeFileSync(dir + '/results.json', JSON.stringify(results, null, 2));
  writeReport(dir, results);
  console.log(dir);
  return { dir, results };
}
if (import.meta.main) {
  const { values } = parseArgs({
    options: {
      games: { type: 'string', default: '100' },
      seed: { type: 'string', default: '1' },
      players: { type: 'string', default: '2,3,4,5' },
      level: { type: 'string', default: 'standard' },
    },
  });
  const games = Number(values.games),
    seed = Number(values.seed),
    counts = values.players.split(',').map(Number),
    level = values.level as Level;
  if (
    !Number.isSafeInteger(games) ||
    games < 1 ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    !levels.includes(level)
  )
    throw new Error('Paramètres invalides');
  run(
    Array.from({ length: games }, (_, i) => ({
      config: config((seed + i) >>> 0, counts[i % counts.length]),
      level,
    })),
  );
}
