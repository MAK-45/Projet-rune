import { it, expect } from 'vitest';
import {
  cleanupContest,
  communitySeats,
  scoreContest,
} from '../../src/lib/engine/contest';
import { createGame, type GameState } from '../../src/lib/engine';
import { bank } from '../../src/lib/engine/resources';
import { config, game, grant, place, frozen, checked } from './fixtures';

function prepare(s: GameState = game()) {
  s.contest = {
    at: 6,
    invert: false,
    control: null,
    blocked: false,
    result: null,
  };
  return s;
}
it('C03 · départage les sommes égales avec la PD de la face courante', () => {
  for (const s of [
    prepare(),
    prepare(createGame(config(['Mercure', 'Saturne']))),
  ]) {
    place(s, '0:1:a');
    place(s, '0:2:a');
    place(s, '1:3:a');
    const light = scoreContest(s);
    expect(light.contest?.result).toMatchObject({
      influence: [3, 3],
      winner: s.first,
    });
    s.players[0].invocations = 1;
    expect(scoreContest(frozen(s)).lastWinner).toBe(0);
  }
});
it('C04 · le Calice inverse Influence puis PD, derrière la mise et le contrôle', () => {
  const s = prepare(createGame(config(['Mercure', 'Mars', 'Uranus'])));
  s.contest!.invert = true;
  s.players[0].followers++;
  place(s, '0:3:a');
  place(s, '1:3:a');
  expect(scoreContest(s).lastWinner).toBe(1);
  place(s, '1:1:a');
  expect(scoreContest(s).lastWinner).toBe(0);
  place(s, '1:3:a', 6, 6);
  expect(scoreContest(s).lastWinner).toBe(1);
  s.contest!.control = 2;
  const scored = checked(scoreContest(frozen(s)));
  expect(scored.lastWinner).toBe(2);
  expect(bank(scored)).toBe(bank(s) + 6);
  expect(scored.players[0].followers).toBe(3);
  expect(scored.pieces['1:3:a'].zone).toMatchObject({ stake: 0 });
});
it('C07 · présence à zéro, Aumône en cas de défaite, victoire en solitaire', () => {
  const s = prepare();
  s.players[1].followers = 0;
  place(s, '1:P');
  expect(scoreContest(s).lastWinner).toBe(1);
  place(s, '0:1:a');
  const scored = scoreContest(s);
  expect(scored.contest?.result).toMatchObject({
    eligible: [0, 1],
    influence: [1, 0],
    winner: 0,
  });
  expect(cleanupContest(scored).players[1].coins).toBe(7);
  // Le bonus +1 de P3 interdit un Patriarche à zéro avec cette carte.
  // Isoler le seuil sur le résultat figé avant acquisition du bonus.
  grant(scored, 1, 'P3-06');
  expect(communitySeats(scored)).toEqual([]);
  expect(communitySeats(scoreContest(scored))).toEqual([1]);
});
it('T09 · les perdants sont payés depuis le PJ dans la limite de la banque', () => {
  const s = prepare(createGame(config(['Mars', 'Mercure', 'Uranus'])));
  for (const p of s.players) p.coins = 33;
  place(s, '0:1:a');
  place(s, '1:1:a');
  place(s, '2:3:a');
  const after = checked(cleanupContest(frozen(scoreContest(s))));
  expect(after.players.map((p) => p.coins)).toEqual([33, 34, 33]);
  expect(bank(after)).toBe(0);
});
