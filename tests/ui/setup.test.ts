import { it, expect } from 'vitest';
import { configure, issue, seats, swapColor } from '../../src/lib/ui/setup';
import { createGame } from '../../src/lib/engine';
it.each([2, 3, 4, 5])(
  'UI04 configure %i humains, sans révéler la graine en jeu',
  (count) => {
    const players = seats(count);
    players[0].name = ' Alix ';
    swapColor(players, players[0], 'blue');
    const { config, names } = configure(players, '0', () => {
      throw new Error('Tirage superflu');
    });
    expect(config.seed).toBe(0);
    expect(names[0]).toBe('Alix');
    expect(createGame(config).players).toHaveLength(count);
    expect(config.seats[0].color).toBe('blue');
    expect(config.seats[1].color).toBe('red');
  },
);
it('refuse les doublons et les graines hors plage', () => {
  const p = seats(2);
  p[0].name = 'Joueur 2';
  expect(issue(p, '')).toMatch(/pseudo/);
  p[0].name = '';
  p[1].rune = p[0].rune;
  expect(issue(p, '')).toMatch(/divinité différente/);
  expect(issue(seats(2), '4294967296')).toMatch(/graine/);
});
