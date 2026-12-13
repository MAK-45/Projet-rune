import { it, expect } from 'vitest';
import { viewFor, type GameState } from '../../src/lib/engine';
import { chooseAction, levels, type Level } from '../../src/lib/ai/policy';
import { deal } from '../engine/card-fixtures';
import { game, place } from '../engine/fixtures';
import { setup } from '../engine/ability-fixtures';

function choose(s: GameState, level: Level = 'standard') {
  const v = viewFor(s, 0);
  const result = chooseAction(v, v.options, level, 123);
  expect(v.options).toContainEqual(result.action);
  return result;
}
it.each(levels)(
  'BOT01 %s ne lit pas la main adverse ni le générateur',
  (level) => {
    const s = setup('Mars');
    deal(s, 0, 'M1a', 'I4c');
    deal(s, 1, 'I1a');
    deal(s, 2, 'I3a');
    const seed = s.rng;
    const first = choose(s, level);
    [s.players[1].hand, s.players[2].hand] = [
      s.players[2].hand,
      s.players[1].hand,
    ];
    s.piles.miracle.reverse();
    expect(choose(s, level)).toEqual(first);
    expect(s.rng).toBe(seed);
  },
);
it('BOT02 préfère une quatrième Foule aux Pièces', () => {
  const s = game();
  s.players[0].crowds = 3;
  s.players[0].followers = 7;
  expect(choose(s).action.decision).toMatchObject({ kind: 'preach', at: 12 });
});
it('BOT02 reprend aux Taudis à zéro Fidèle puis termine un commerce sans gain', () => {
  const s = game();
  s.players[0].followers = 0;
  expect(choose(s).action.decision).toMatchObject({ kind: 'preach', at: 3 });
  s.stack = [{ kind: 'trade', queue: [0] }];
  expect(choose(s)).toMatchObject({
    botRng: 123,
    action: { decision: { kind: 'endTrade' } },
  });
});
it('BOT02 donne la carte la moins chère et refuse une Communauté déficitaire', () => {
  const s = setup('Mars');
  deal(s, 0, 'M1c', 'I1a');
  s.stack.push({ kind: 'give', queue: [0], to: 1, handOnly: true });
  expect(choose(s).action.decision).toEqual({ kind: 'give', card: 'M1c' });
  s.stack = [{ kind: 'community', queue: [0] }];
  place(s, '0:1:a', 8);
  s.contest!.at = 8;
  s.contest!.result = {
    winner: 1,
    influence: [1, 2],
    eligible: [0, 1],
    usedCommunity: [],
  };
  expect(choose(s).action.decision.kind).toBe('declineEffect');
});
it('Seed 10 · ne dépense pas le dernier Fidèle pour déclencher la prime de reprise', () => {
  const s = game();
  s.players[0].followers = 1;
  s.players[0].placements = 3;
  s.players[0].coins = 1;
  place(s, '0:P', 3);
  place(s, '0:1:a', 3);
  place(s, '0:2:a', 3);
  place(s, '1:3:a', 3);
  place(s, '1:2:a', 3);
  expect(choose(s).action.decision.kind).toBe('pray');
});
