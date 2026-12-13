import { expect, test } from 'vitest';
import {
  divinePower,
  localInfluence,
  patriarchStrength,
} from '../../src/lib/engine/influence';
import { buildAltar, returnPriest } from '../../src/lib/engine/pieces';
import { lose } from '../../src/lib/engine/resources';
import { checked, frozen, game, grant, place } from './fixtures';

test('T01 · les bonus et pertes modifient immédiatement le Patriarche', () => {
  const s = game();
  place(s, '0:P');
  grant(s, 0, 'P5');
  grant(s, 0, 'P6');
  expect(patriarchStrength(s, 0)).toBe(5);
  s.supremacy = { owner: 0, sinceTurn: 1, spent: true };
  expect(localInfluence(s, 0, 6).influence).toBe(12);
  const after = checked(lose(frozen(s), 0, 'followers', 1));
  expect(localInfluence(after, 0, 6).influence).toBe(11);
  expect(patriarchStrength(after, 1)).toBe(2);
  expect(divinePower(after, 0)).toBe(20);
  after.players[0].invocations = 1;
  expect(divinePower(after, 0)).toBe(22);
});

test('un Patriarche de force nulle maintient la présence', () => {
  const s = game();
  s.players[0].followers = 0;
  place(s, '0:P');
  expect(localInfluence(s, 0, 6)).toEqual({
    present: true,
    influence: 0,
    priests: 1,
    altars: 0,
  });
  expect(localInfluence(s, 0, 5).present).toBe(false);
});

test('T05 · un seul Autel par couleur sans modifier les ressources ni le rang', () => {
  const s = game();
  for (const id of ['0:2:a', '0:2:b', '0:P', '1:1:a']) place(s, id);
  expect(localInfluence(s, 0, 6).influence).toBe(6);
  const after = checked(buildAltar(frozen(s), 0, '0:2:a'));
  expect(localInfluence(after, 0, 6).influence).toBe(8);
  expect(after.players).toEqual(s.players);
  expect(buildAltar(after, 0, '0:2:b')).toBeNull();
  expect(buildAltar(after, 0, '1:1:a')).toBeNull();
  const both = checked(buildAltar(after, 1, '1:1:a'));
  expect(localInfluence(both, 1, 6).influence).toBe(4);
});

test('T06 · un Autel seul reste présent et bénéficie de Noviciats', () => {
  const s = game();
  place(s, '0:3:a');
  const after = checked(buildAltar(s, 0, '0:3:a'));
  expect(returnPriest(after, '0:3:a')).toBeNull();
  expect(localInfluence(after, 0, 6)).toEqual({
    present: true,
    influence: 4,
    altars: 1,
    priests: 0,
  });
  grant(after, 0, 'P6');
  expect(localInfluence(checked(after), 0, 6).influence).toBe(5);
});
