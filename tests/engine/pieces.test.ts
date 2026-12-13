import { expect, test } from 'vitest';
import {
  buildAltar,
  destroyAltar,
  gainToken,
  readyPriests,
  reinforce,
  returnPriest,
  ritual,
  sacrifice,
  upgrade,
  weakenAt,
} from '../../src/lib/engine/pieces';
import { localInfluence } from '../../src/lib/engine/influence';
import { bank, lose } from '../../src/lib/engine/resources';
import { checked, frozen, game, place } from './fixtures';

test('T02 · le Patriarche disponible paie un Rituel à sa force courante', () => {
  const s = frozen(game());
  expect(ritual(s, 0, '0:P', 3)).toBeNull();
  expect(sacrifice(s, 0, '0:P')).toBeNull();
  expect(upgrade(s, 0, '0:P', 1)).toBeNull();
  const engaged = checked(ritual(s, 0, '0:P', 2));
  expect(readyPriests(engaged, 0)).not.toContain('0:P');
  const reduced = checked(lose(engaged, 0, 'followers', 1));
  expect(reduced.pieces['0:P'].zone.kind).toBe('ritual');
  expect(readyPriests(checked(returnPriest(reduced, '0:P')), 0)).toContain(
    '0:P',
  );
});

test('T02 · le Patriarche sur place ne peut pas être modifié directement', () => {
  const s = game();
  place(s, '0:P');
  expect(weakenAt(s, 6, 2)).toBeNull();
  place(s, '0:3:a');
  expect(ritual(frozen(s), 0, '0:P', 2)).toBeNull();
  expect(reinforce(s, 0, '0:P', 2)).toBeNull();
  expect(buildAltar(s, 0, '0:P')).toBeNull();
  const result = checked(weakenAt(s, 6, 2));
  expect(result.pieces['0:P']).toEqual(s.pieces['0:P']);
  expect(localInfluence(result, 0, 6).influence).toBe(3);
});

test('Rituel exact, sacrifice et disponibilité excluent les pièces non éligibles', () => {
  const s = frozen(game());
  expect(ritual(s, 0, '0:3:a', 2, 'exact')).toBeNull();
  const result = checked(ritual(s, 0, '0:3:a', 3, 'exact'));
  expect(readyPriests(result, 0)).toEqual(['0:1:a', '0:2:a', '0:P']);
  for (const id of ['absent', '1:1:a', '0:1:b', '0:3:a']) {
    expect(sacrifice(result, 0, id)).toBeNull();
    expect(ritual(result, 0, id, 1)).toBeNull();
    expect(upgrade(result, 0, id, 1)).toBeNull();
  }
  expect(checked(sacrifice(result, 0, '0:2:a')).pieces['0:2:a'].zone.kind).toBe(
    'stock',
  );
});

test('T03 · hausse bornée à 5 et impossible sans jeton libre', () => {
  const s = game();
  s.pieces['0:4:a'].zone = { kind: 'ready' };
  const improved = checked(upgrade(frozen(s), 0, '0:4:a', 2));
  expect(improved.pieces['0:4:a'].zone.kind).toBe('stock');
  expect(improved.pieces['0:5:a'].zone.kind).toBe('ready');
  expect(upgrade(improved, 0, '0:5:a', 1)).toBeNull();
  const empty = game();
  for (const id of ['0:4:a', '0:5:a', '0:5:b', '0:5:c'])
    empty.pieces[id].zone = { kind: 'ready' };
  expect(upgrade(frozen(empty), 0, '0:4:a', 2)).toBeNull();
});

test('T04 · le plus petit jeton libre remplace le support, sans déplacer l’Autel', () => {
  const s = game();
  for (const id of ['0:1:b', '0:1:c', '0:4:a', '0:5:a', '0:5:b'])
    s.pieces[id].zone = { kind: 'ready' };
  s.pieces['0:5:c'].zone = { kind: 'altar', at: 7 };
  const result = checked(upgrade(frozen(s), 0, '0:4:a', 1));
  expect(result.pieces['0:5:c'].zone.kind).toBe('ready');
  expect(result.pieces['0:2:b'].zone).toEqual({ kind: 'altar', at: 7 });
  expect(localInfluence(result, 0, 7).influence).toBe(4);
  expect(checked(destroyAltar(result, '0:2:b')).pieces['0:2:b'].zone.kind).toBe(
    'stock',
  );
});

test('B3 · priorité au stock puis au plus petit Lieu, indépendamment des copies', () => {
  const s = game();
  s.pieces['0:5:a'].zone = { kind: 'altar', at: 9 };
  s.pieces['0:5:b'].zone = { kind: 'altar', at: 3 };
  const first = checked(gainToken(frozen(s), 0, 5));
  expect(first.pieces['0:5:c'].zone.kind).toBe('ready');
  const second = checked(gainToken(first, 0, 5));
  expect(second.pieces['0:5:b'].zone.kind).toBe('ready');
  expect(second.pieces['0:5:a'].zone).toEqual({ kind: 'altar', at: 9 });
  expect(second.pieces['0:1:b'].zone).toEqual({ kind: 'altar', at: 3 });
});

test('B3 · sans support de remplacement, aucun Prêtre disponible ne peut être emprunté', () => {
  const s = game();
  for (const p of Object.values(s.pieces))
    if (p.seat === 0) p.zone = { kind: 'ready' };
  s.pieces['0:5:a'].zone = { kind: 'altar', at: 9 };
  expect(gainToken(frozen(s), 0, 5)).toBeNull();
});

test('T07 · mise et bonus suivent le remplacement puis disparaissent à la sortie', () => {
  const s = game();
  place(s, '0:3:a', 8, 8);
  const boosted = checked(reinforce(frozen(s), 0, '0:3:a', 7));
  const improved = checked(upgrade(boosted, 0, '0:3:a', 2));
  expect(localInfluence(improved, 0, 8).influence).toBe(12);
  expect(bank(improved)).toBe(82);
  expect(improved.pieces['0:5:a'].zone).toEqual({
    kind: 'board',
    at: 8,
    stake: 8,
    boost: 7,
  });
  const out = checked(returnPriest(improved, '0:5:a'));
  expect(out.pieces['0:5:a'].zone).toEqual({ kind: 'ready' });
  expect(bank(out)).toBe(90);
  const altar = checked(buildAltar(improved, 0, '0:5:a'));
  expect(bank(altar)).toBe(90);
  expect(localInfluence(altar, 0, 8).influence).toBe(4);
});

test('INT03 · le J3 rendu est utilisable par le J5 dans les deux ordres', () => {
  const s = game();
  place(s, '0:3:a');
  place(s, '0:5:a', 6, 6);
  s.pieces['0:3:b'].zone = { kind: 'ready' };
  s.pieces['0:3:c'].zone = { kind: 'ritual' };
  const reversed = {
    ...s,
    pieces: Object.fromEntries(Object.entries(s.pieces).reverse()),
  };
  const result = checked(weakenAt(frozen(s), 6, 2));
  expect(checked(weakenAt(frozen(reversed), 6, 2))).toEqual(result);
  expect(result.pieces['0:3:a'].zone).toEqual({
    kind: 'board',
    at: 6,
    stake: 6,
    boost: 0,
  });
  expect(result.pieces['0:1:b'].zone).toEqual(s.pieces['0:3:a'].zone);
  expect(result.pieces['0:5:a'].zone.kind).toBe('stock');
});

test('INT03 · une seule couleur en pénurie annule toutes les baisses', () => {
  const s = game();
  place(s, '0:3:a');
  place(s, '1:2:a');
  s.pieces['1:1:b'].zone = { kind: 'ready' };
  s.pieces['1:1:c'].zone = { kind: 'ritual' };
  expect(weakenAt(frozen(s), 6, 2)).toBeNull();
  expect(s.pieces['0:3:a'].zone.kind).toBe('board');
});

test('B3 · les valeurs demandées sont réservées avant de substituer un support', () => {
  const s = game();
  place(s, '0:3:a');
  place(s, '0:4:a');
  s.pieces['0:1:b'].zone = { kind: 'altar', at: 4 };
  s.pieces['0:1:c'].zone = { kind: 'ritual' };
  s.pieces['0:2:c'].zone = { kind: 'ready' };
  const result = checked(weakenAt(frozen(s), 6, 2));
  expect(result.pieces['0:2:b'].zone.kind).toBe('board');
  expect(result.pieces['0:3:a'].zone).toEqual({ kind: 'altar', at: 4 });
});

test('B5 · un jeton déjà à 1 permet la baisse sans changer de support', () => {
  const s = game();
  place(s, '0:1:c', 6, 6);
  const boosted = checked(reinforce(s, 0, '0:1:c', 2));
  expect(checked(weakenAt(frozen(boosted), 6, 2))).toEqual(boosted);
});
