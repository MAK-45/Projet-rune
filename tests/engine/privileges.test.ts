import { expect, it } from 'vitest';
import { cardActions, type CardEffect } from '../../src/lib/engine';
import { discardCards } from '../../src/lib/engine/cards';
import {
  patriarchStrength,
  localInfluence,
} from '../../src/lib/engine/influence';
import { transferPrivilege } from '../../src/lib/engine/privileges';
import { gain } from '../../src/lib/engine/resources';
import { deal, round } from './card-fixtures';
import { checked, frozen, game, grant } from './fixtures';
import { scenario } from './place-fixtures';

it('P5 · Exilés récompense seulement les Intrigues du détenteur', () => {
  const s = round();
  grant(s, 1, 'P5');
  deal(s, 0, 'I1a');
  deal(s, 1, 'I1b');
  const r = scenario(
    s,
    cardActions(() => (state) => ({ state, events: [] })),
  );
  r.play({ kind: 'play', card: 'I1a' });
  expect(r.state.players.map((p) => p.followers)).toEqual([2, 2]);
  r.play({ kind: 'play', card: 'I1b' });
  expect(r.state.players.map((p) => p.followers)).toEqual([2, 3]);
});
it('P6 · défausser Noviciats retire ses bonus sur tous les Autels et le Patriarche', () => {
  const s = game();
  grant(s, 0, 'P6');
  s.pieces['0:1:a'].zone = { kind: 'altar', at: 3 };
  s.pieces['0:2:a'].zone = { kind: 'altar', at: 9 };
  const after = checked(discardCards(frozen(s), 0, ['P6']));
  for (const at of [3, 9] as const) {
    expect(localInfluence(s, 0, at).influence).toBe(5);
    expect(localInfluence(after, 0, at).influence).toBe(4);
  }
  expect(patriarchStrength(s, 0) - patriarchStrength(after, 0)).toBe(2);
  expect(after.piles.privilege.at(-1)).toBe('P6');
});
it('P7 · Magus ajoute trois Pièces après le gain du Miracle du détenteur', () => {
  const s = round();
  grant(s, 0, 'P7');
  deal(s, 0, 'M4a');
  deal(s, 1, 'M4b');
  // Isoler le gain de M4 avant le branchement des cibles en 3.13.
  const reward: CardEffect = (_, actor) => (state) => ({
    state: checked(gain(state, actor, 'coins', 7)),
    events: [],
  });
  const r = scenario(s, cardActions(reward));
  expect(r.play({ kind: 'play', card: 'M4a' }).map((e) => e.code)).toEqual([
    'play',
    'passive',
  ]);
  expect(r.state.players[0].coins).toBe(15);
  r.play({ kind: 'play', card: 'M4b' });
  expect(r.state.players.map((p) => p.coins)).toEqual([15, 12]);
  expect(r.state.piles.miracle.slice(-2)).toEqual(['M4a', 'M4b']);
});
it('B11 · Exilés acquis pendant le jeu récompense déjà cette Intrigue', () => {
  const s = round();
  grant(s, 1, 'P5');
  deal(s, 0, 'I7a');
  expect(transferPrivilege(s, 0, 1, 'P5')).toBeNull();
  expect(transferPrivilege(s, 1, 1, 'P5')).toBeNull();
  const r = scenario(
    s,
    cardActions(() => (state) => ({
      state: checked(transferPrivilege(state, 1, 0, 'P5')),
      events: [],
    })),
  );
  r.play({ kind: 'play', card: 'I7a' });
  expect(r.state.players[0]).toMatchObject({
    followers: 3,
    privileges: ['P5'],
  });
  expect(r.state.players[1]).toMatchObject({ followers: 2, privileges: [] });
});
it.each([0, 1])(
  'P7 · stock de %i Pièce(s), gain partiel ou nul sans annuler le jeu',
  (stock) => {
    const s = round();
    grant(s, 0, 'P7');
    deal(s, 0, 'M1a');
    s.players[1].coins = 95 - stock;
    const r = scenario(
      s,
      cardActions(() => (state) => ({ state, events: [] })),
    );
    r.play({ kind: 'play', card: 'M1a' });
    expect(r.state.players[0].coins).toBe(5 + stock);
    expect(r.state.piles.miracle.at(-1)).toBe('M1a');
  },
);
