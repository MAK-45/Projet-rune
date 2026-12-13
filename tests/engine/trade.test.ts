import { it, expect } from 'vitest';
import { IllegalAction, type GameState } from '../../src/lib/engine';
import { patriarchStrength } from '../../src/lib/engine/influence';
import { game, grant } from './fixtures';
import { play, getLegalActions } from './intention-fixtures';

function market() {
  const s = game();
  const cards = [
    ...s.piles.privilege,
    ...s.market.filter((id) => id !== null),
  ].filter((id) => id !== 'P5' && id !== 'P6');
  s.market = ['P5', 'P6', cards.pop()!];
  s.piles.privilege = cards;
  s.players[0].hand = ['I3c', s.piles.miracle.shift()!];
  s.piles.intrigue = s.piles.intrigue.filter((id) => id !== 'I3c');
  return s;
}
function sell(state: GameState) {
  return play(state, { kind: 'sell', card: 'I3c' });
}
it('A07 · vend une Intrigue scellée et achète un Privilège immédiatement actif', () => {
  let s = play(market(), { kind: 'pray' });
  expect(() => play(s, { kind: 'sell', card: s.players[0].hand[1] })).toThrow(
    IllegalAction,
  );
  expect(() => play(s, { kind: 'buy', slot: 0 })).toThrow(IllegalAction);
  s = sell(s);
  expect(s.players[0].coins).toBe(20);
  expect(s.piles.intrigue.at(-1)).toBe('I3c');
  expect(() => sell(s)).toThrow(IllegalAction);
  s = play(s, { kind: 'buy', slot: 0 });
  expect(s.players[0]).toMatchObject({ coins: 9, privileges: ['P5'] });
  expect(patriarchStrength(s, 0)).toBe(3);
  expect(s.market[0]).toBeNull();
  expect(getLegalActions(play(s, { kind: 'endTrade' }))[0].actor).toBe(1);
});
it('A08 · deux achats laissent deux trous, sans rachat ni transaction après clôture', () => {
  const initial = market();
  initial.players[0].coins = 30;
  let s = play(initial, { kind: 'pray' });
  s = play(play(s, { kind: 'buy', slot: 0 }), { kind: 'buy', slot: 1 });
  expect(s.players[0].coins).toBe(7);
  expect(s.market).toEqual([null, null, initial.market[2]]);
  expect(() => play(s, { kind: 'buy', slot: 0 })).toThrow(IllegalAction);
  expect(() => sell(play(s, { kind: 'endTrade' }))).toThrow(IllegalAction);
});
it('A07 et T09 · vente plafonnée sans passif, impossible à banque vide, possible après achat', () => {
  const initial = market();
  grant(initial, 0, 'P5');
  initial.players[0].coins = 12;
  initial.players[1].coins = 88;
  const s = play(initial, { kind: 'pray' });
  expect(() => sell(s)).toThrow(IllegalAction);
  const after = sell(play(s, { kind: 'buy', slot: 1 }));
  expect(after.players[0]).toMatchObject({ followers: 2, coins: 12 });
});
