import { expect } from 'vitest';
import {
  createDecisionEngine,
  createGame,
  IllegalAction,
  placeRules,
  type Decision,
  type GameState,
} from '../../src/lib/engine';
import { config, frozen, place } from './fixtures';

export const engine = createDecisionEngine(placeRules());
export const ability = (id: string): Decision => ({ kind: 'ability', id });
export const pick = (
  value: string,
  field: 'piece' | 'card' = 'piece',
): Decision => ({ kind: 'pick', choice: { field, value } });
export const legal = (s: GameState) =>
  engine.getLegalActions(s).map((a) => a.decision);

export function setup(
  rune: GameState['players'][number]['rune'],
  dark = false,
) {
  const s = createGame(
    config([
      rune,
      rune === 'Mars' ? 'Fortuna' : 'Mars',
      rune === 'Mercure' ? 'Fortuna' : 'Mercure',
      rune === 'Minerve' ? 'Fortuna' : 'Minerve',
    ]),
  );
  s.players[0].invocations = dark ? 1 : 0;
  s.first = 0;
  place(s, '1:P');
  s.contest = {
    at: 6,
    control: null,
    invert: false,
    blocked: false,
    result: null,
  };
  s.stack = [
    { kind: 'scan', next: 7 },
    { kind: 'cleanup' },
    { kind: 'round', queue: [0, 1, 2, 3] },
  ];
  return s;
}

export function act(initial: GameState, ...decisions: Decision[]) {
  return decisions.reduce(
    (s, decision) =>
      engine.applyAction(frozen(s), {
        actor: engine.getLegalActions(s)[0].actor,
        revision: s.revision,
        decision,
      }),
    initial,
  );
}

export function verify(s: GameState, id: string, ...params: Decision[]) {
  const opposite = structuredClone(s);
  opposite.players[0].invocations = s.players[0].invocations ? 0 : 1;
  const other = structuredClone(s);
  other.players[0].rune = other.config.seats[0].rune =
    s.players[0].rune === 'Uranus' ? 'Orcus' : 'Uranus';
  for (const invalid of [opposite, other]) {
    expect(legal(invalid)).not.toContainEqual(ability(id));
    expect(() => act(invalid, ability(id))).toThrow(IllegalAction);
  }
  const next = act(s, ability(id), ...params);
  expect(engine.getLegalActions(next)[0].actor).not.toBe(0);
  expect(() =>
    engine.applyAction(next, {
      actor: 0,
      revision: next.revision,
      decision: ability(id),
    }),
  ).toThrow(IllegalAction);
  return next;
}
