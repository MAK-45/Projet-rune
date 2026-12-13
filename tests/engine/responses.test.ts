import type { Seat } from '../../src/lib/engine/types';
import { expect, it } from 'vitest';
import {
  createDecisionEngine,
  createGame,
  IllegalAction,
  openTurn,
  placeRules,
  type Decision,
  type GameState,
} from '../../src/lib/engine';
import { deal, round } from './card-fixtures';
import { config, frozen, game, grant, place } from './fixtures';
import { end, pass, pray } from './place-fixtures';

const engine = createDecisionEngine(placeRules());
function step(state: GameState, actor: Seat, decision: Decision) {
  return engine.transition(frozen(state), {
    actor,
    revision: state.revision,
    decision,
  });
}
const give = (card: string): Decision => ({ kind: 'give', card });
const loseAltar = (piece: string): Decision => ({ kind: 'loseAltar', piece });
const theft: Decision = { kind: 'play', card: 'I6a' };

it('I3 · seule la victime choisit un de ses Autels, y compris à un autre Lieu', () => {
  const s = round();
  deal(s, 0, 'I3a', 'M1a');
  deal(s, 1, 'M1b', 'M2b', 'M3b');
  grant(s, 0, 'P5');
  grant(s, 0, 'P6');
  s.supremacy = { owner: 0, sinceTurn: 1, spent: false };
  Object.assign(s.players[1], { crowds: 1, followers: 1 });
  s.pieces['0:2:a'].zone = { kind: 'altar', at: 10 };
  s.pieces['1:1:a'].zone = { kind: 'altar', at: 6 };
  s.pieces['1:2:a'].zone = { kind: 'altar', at: 3 };
  const pending = step(s, 0, { kind: 'play', card: 'I3a' }).state;
  expect(pending.players[1]).toMatchObject({ crowds: 0, followers: 0 });
  expect(pending.players[0].followers).toBe(2);
  expect(engine.getLegalActions(pending).map((a) => a.decision)).toEqual([
    loseAltar('1:1:a'),
    loseAltar('1:2:a'),
  ]);
  expect(() => step(pending, 0, loseAltar('1:2:a'))).toThrow(IllegalAction);
  expect(() => step(pending, 1, loseAltar('0:2:a'))).toThrow(IllegalAction);
  expect(() => step(pending, 1, pass)).toThrow(IllegalAction);
  const after = step(
    JSON.parse(JSON.stringify(pending)),
    1,
    loseAltar('1:2:a'),
  ).state;
  expect(after.pieces['1:1:a'].zone).toEqual({ kind: 'altar', at: 6 });
  expect(after.pieces['1:2:a'].zone.kind).toBe('stock');
  expect(after.players[0].followers).toBe(3);
  expect(after.players[1]).toMatchObject({ crowds: 0, followers: 0 });
  expect(after.stack.at(-1)).toEqual({ kind: 'round', queue: [1] });
});

it('I6 · ordre depuis le PJ, sauvegarde entre dons privés, reprise de la ronde et passif unique', () => {
  const s = createGame(
    config(['Mars', 'Orcus', 'Saturne', 'Mercure', 'Uranus']),
  );
  expect(s.first).toBe(2);
  s.contest = round().contest;
  s.stack = round().stack;
  s.celebrating = 3;
  grant(s, 0, 'P5');
  grant(s, 1, 'P6');
  deal(s, 0, 'I6a');
  deal(s, 1, 'M1a', 'M2a');
  deal(s, 2, 'M3a');
  deal(s, 3, 'I9c');
  place(s, '1:1:a');
  place(s, '4:1:a');
  s.pieces['3:1:a'].zone = { kind: 'altar', at: 6 };
  // 2 est absent, 3 célèbre mais répond, 4 n'a rien à donner, 1 doit encore jouer.
  const pending = step(s, 0, theft).state;
  expect(pending.stack.at(-1)).toEqual({
    kind: 'give',
    queue: [3, 1],
    to: 0,
    handOnly: true,
  });
  expect(() => step(pending, 1, give('M1a'))).toThrow(IllegalAction);
  const first = step(pending, 3, give('I9c'));
  expect(first.events).toEqual([
    { code: 'give', values: [3, 0, 'I9c'], audience: [3, 0] },
  ]);
  expect(first.state.piles.intrigue).not.toContain('I6a');
  expect(first.state.players[0]).toMatchObject({ hand: ['I9c'], followers: 2 });
  expect(() => step(first.state, 1, give('P6'))).toThrow(IllegalAction);
  expect(() => step(first.state, 1, pass)).toThrow(IllegalAction);
  const saved = JSON.parse(JSON.stringify(first.state));
  const action = {
    revision: first.state.revision,
    actor: 1 as const,
    decision: give('M2a'),
  };
  const resumed = engine.resume(saved, [action]);
  expect(resumed).toEqual(engine.transition(first.state, action));
  expect(resumed.events).toEqual([
    { code: 'give', values: [1, 0, 'M2a'], audience: [1, 0] },
    { code: 'passive', values: [0, 'P5', 1], audience: 'public' },
  ]);
  expect(resumed.state.players[0]).toMatchObject({
    hand: ['I9c', 'M2a'],
    followers: 3,
  });
  expect(resumed.state.players[1]).toMatchObject({
    hand: ['M1a'],
    privileges: ['P6'],
  });
  expect(resumed.state.piles.intrigue).toEqual([...s.piles.intrigue, 'I6a']);
  expect(resumed.state.stack.at(-1)).toEqual({ kind: 'round', queue: [1] });
  expect(() => engine.applyAction(resumed.state, action)).toThrow(
    IllegalAction,
  );
});

it('I6 · une main vide, une Influence nulle ou une absence ne suffit pas', () => {
  const s = round();
  deal(s, 0, 'I6a');
  grant(s, 1, 'P5');
  place(s, '1:1:a');
  expect(() => step(s, 0, theft)).toThrow(IllegalAction);
  const other = round();
  deal(other, 0, 'I6a');
  deal(other, 1, 'M1a');
  other.players[1].followers = 0;
  expect(() => step(other, 0, theft)).toThrow(IllegalAction);
  const zero = structuredClone(other);
  place(zero, '1:P');
  expect(() => step(zero, 0, theft)).toThrow(IllegalAction);
});

it('A12 · après Célébration, I5 atteint le propriétaire d’un Autel sans le faire agir', () => {
  const s = game();
  s.turn = 2;
  s.supremacy = { owner: 0, sinceTurn: 1, spent: false };
  s.players[0].crowds = 1;
  s.pieces['0:1:a'].zone = { kind: 'altar', at: 6 };
  deal(s, 1, 'I5a');
  let state = step(openTurn(s), 0, {
    kind: 'celebrate',
    reward: 'coins',
  }).state;
  for (const decision of [
    { kind: 'preach', piece: '1:1:a', at: 6 } as const,
    pray,
    end,
    { kind: 'play', card: 'I5a' } as const,
  ]) {
    state = step(state, 1, decision).state;
  }
  expect(state.celebrating).toBe(0);
  expect(state.players[0].crowds).toBe(0);
  expect(state.contest?.result?.winner).toBe(1);
  expect(state.stack.at(-1)).toEqual({ kind: 'winner', queue: [1] });
});
