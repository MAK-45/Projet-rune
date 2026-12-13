import { expect, test } from 'vitest';
import { assertInvariants } from '../../src/lib/engine/invariants';
import { createGame } from '../../src/lib/engine/setup';
import type { GameState } from '../../src/lib/engine/types';
import { config } from './fixtures';

const invalid: [string, (s: GameState) => void, RegExp][] = [
  [
    'carte dupliquée',
    (s) => s.players[0].hand.push(s.piles.miracle[0]),
    /Carte dupliquée/,
  ],
  ['carte absente', (s) => s.piles.intrigue.pop(), /Carte manquante/],
  [
    'mauvaise pioche',
    (s) => s.piles.intrigue.push(s.piles.miracle.pop()!),
    /zone incompatible/,
  ],
  [
    'banque vide dépassée par une mise',
    (s) => {
      s.players[0].coins = 93;
      s.pieces['0:1:a'].zone = { kind: 'board', at: 3, stake: 3, boost: 0 };
    },
    /Banque négative/,
  ],
  ['stock de Fidèles négatif', (s) => (s.players[1].followers = 10), /Fidèles/],
  [
    'stock de Foules négatif',
    (s) => (s.players[0].crowds = 17),
    /Stock de Foules/,
  ],
  ['solde négatif', (s) => (s.players[0].coins = -1), /Pièces/],
  [
    'mise sans porteur',
    (s) => Object.assign(s.pieces['1:P'].zone, { stake: 4 }),
    /Mise sans porteur/,
  ],
  [
    'mise déplacée',
    (s) =>
      (s.pieces['1:P'].zone = { kind: 'board', at: 4, stake: 5, boost: 0 }),
    /Mise hors destination/,
  ],
  ['jeton manquant', (s) => delete s.pieces['0:1:a'], /Prêtre manquant/],
  [
    'Patriarche en stock',
    (s) => (s.pieces['1:P'].zone = { kind: 'stock' }),
    /Zone du Patriarche/,
  ],
  ['siège absent', (s) => (s.first = 2), /Siège/],
  [
    'siège absent dans la file',
    (s) => s.stack.push({ kind: 'intention', queue: [4] }),
    /Siège/,
  ],
  ['révision fractionnaire', (s) => (s.revision = 0.5), /Révision/],
  ['générateur bloqué', (s) => (s.rng = 0), /Générateur/],
];
test.each(invalid)('D07 · erreur précise pour %s', (_, edit, error) => {
  const game = createGame(config());
  edit(game);
  expect(() => assertInvariants(game)).toThrow(error);
});

test('D07 · les cartes en attente restent comptées une seule fois', () => {
  const game = createGame(config());
  const drawn = game.piles.intrigue.splice(0, 2);
  game.stack.push({ kind: 'keep', actor: 1, drawn });
  expect(() => assertInvariants(game)).not.toThrow();
  game.players[1].hand.push(drawn[0]);
  expect(() => assertInvariants(game)).toThrow(/Carte dupliquée/);
});
