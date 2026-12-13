import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import {
  createGame,
  engine,
  type Action,
  type Config,
  type GameState,
} from '../src/lib/engine';

export const version = 'rune-1';
export type Trace = {
  version: string;
  policy: string;
  config: Config;
  streams: number[];
  limits: { turns: number; actions: number };
  actions: Action[];
  hashes: string[];
  state: GameState;
  pending?: Action;
  error?: string;
};
export function digest(s: GameState) {
  return createHash('sha256').update(JSON.stringify(s)).digest('hex');
}
export function replay(trace: Trace) {
  if (trace.version !== version || trace.actions.length !== trace.hashes.length)
    throw new Error('Trace incompatible');
  let state = createGame(trace.config);
  for (const [i, action] of trace.actions.entries()) {
    state = engine.applyAction(state, action);
    if (digest(state) !== trace.hashes[i])
      throw new Error('Divergence à la révision ' + state.revision);
  }
  if (!isDeepStrictEqual(state, trace.state))
    throw new Error('État final différent');
  if (trace.pending) engine.applyAction(state, trace.pending);
  return state;
}
if (import.meta.main) {
  const trace: Trace = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const state = replay(trace);
  console.log({
    revision: state.revision,
    turn: state.turn,
    outcome: state.outcome,
    error: trace.error,
  });
  if (trace.error) process.exitCode = 1;
}
