import { expect, it } from 'vitest';
import { IllegalAction } from '../../src/lib/engine';
import { readyPriests } from '../../src/lib/engine/pieces';
import { ability, act, legal, pick, setup, verify } from './ability-fixtures';
import { place } from './fixtures';

it('O1 compte les Prêtres de toutes les couleurs, sans Autels', () => {
  const s = setup('Orcus');
  place(s, '1:1:a');
  place(s, '2:2:a');
  s.pieces['0:3:a'].zone = { kind: 'altar', at: 6 };
  const pending = act(structuredClone(s), ability('O1'));
  expect(legal(pending)).toEqual([pick('0:2:a')]);
  expect(() => act(pending, pick('0:1:a'))).toThrow(IllegalAction);
  const next = verify(s, 'O1', pick('0:2:a'));
  expect(next.players[0].followers).toBe(5);
  expect(next.pieces['0:2:a'].zone.kind).toBe('stock');
});

it('O1 exige un bénéfice et un sacrifice disponible', () => {
  const s = setup('Orcus');
  s.players[0].followers = 9;
  expect(legal(s)).not.toContainEqual(ability('O1'));
  s.players[0].followers = 2;
  s.pieces['1:P'].zone = { kind: 'ready' };
  s.pieces['1:1:a'].zone = { kind: 'altar', at: 6 };
  expect(legal(s)).not.toContainEqual(ability('O1'));
  place(s, '0:2:a');
  place(s, '0:3:a', 7);
  expect(legal(s)).not.toContainEqual(ability('O1'));
});

it('O2 rend un 5 disponible, libère la mise et paie deux Pièces', () => {
  const s = setup('Orcus');
  s.players[0].followers = 1;
  place(s, '0:4:a', 6, 6);
  place(s, '0:P');
  place(s, '0:1:a', 7);
  expect(legal(act(structuredClone(s), ability('O2')))).toEqual([
    pick('0:4:a'),
  ]);
  const next = verify(s, 'O2', pick('0:4:a'));
  expect(next.players[0]).toMatchObject({ coins: 7, followers: 0 });
  expect(next.pieces['0:4:a'].zone).toEqual({ kind: 'stock' });
  expect(next.pieces['0:5:a'].zone).toEqual({ kind: 'ready' });
});

it('O2 exige un Fidèle et une amélioration réalisable', () => {
  const s = setup('Orcus');
  place(s, '0:3:a');
  s.players[0].followers = 0;
  expect(legal(s)).not.toContainEqual(ability('O2'));
  s.players[0].followers = 1;
  for (const id of ['0:5:a', '0:5:b', '0:5:c']) place(s, id);
  expect(legal(s)).not.toContainEqual(ability('O2'));
});

it('O3 exige exactement un 1 et ne frappe que les Lumières', () => {
  const s = setup('Orcus', true);
  for (const p of s.players) p.crowds = 1;
  s.players[3].invocations = 1;
  expect(legal(act(structuredClone(s), ability('O3')))).toEqual([
    pick('0:1:a'),
  ]);
  const next = verify(s, 'O3', pick('0:1:a'));
  expect(next.players.map((p) => p.crowds)).toEqual([1, 0, 0, 1]);
  expect(next.players[0].hand).toEqual([s.piles.miracle[0]]);
  expect(next.pieces['0:1:a'].zone.kind).toBe('stock');
});

it('O3 sans 1 disponible est impossible', () => {
  const s = setup('Orcus', true);
  place(s, '0:1:a');
  expect(legal(s)).not.toContainEqual(ability('O3'));
});

it('O4 compte le Patriarche disponible avant le gain', () => {
  const s = setup('Orcus', true);
  place(s, '0:1:a');
  const next = verify(s, 'O4');
  expect(next.players[0].followers).toBe(0);
  expect(next.pieces['0:3:b'].zone.kind).toBe('ready');
});

it.each([0, 6, 3])('O4 dépense même sans gain pour %i disponibles', (count) => {
  const s = setup('Orcus', true);
  if (count === 0) for (const id of readyPriests(s, 0)) place(s, id);
  if (count === 6)
    for (const id of ['0:4:a', '0:5:a']) s.pieces[id].zone = { kind: 'ready' };
  if (count === 3) for (const id of ['0:1:a', '0:3:b', '0:3:c']) place(s, id);
  expect(readyPriests(s, 0)).toHaveLength(count);
  const next = act(s, ability('O4'));
  expect(next.players[0].followers).toBe(0);
  expect(next.pieces).toEqual(s.pieces);
});

it('O4 ne dispense jamais du coût', () => {
  const s = setup('Orcus', true);
  s.players[0].followers = 1;
  expect(legal(s)).not.toContainEqual(ability('O4'));
});

it('O3 sans Miracle exige une Foule à retirer en Lumière', () => {
  const s = setup('Orcus', true);
  s.players[2].hand.push(...s.piles.miracle.splice(0));
  expect(legal(s)).not.toContainEqual(ability('O3'));
  s.players[1].crowds = 1;
  const next = act(s, ability('O3'), pick('0:1:a'));
  expect(next.players[1].crowds).toBe(0);
  expect(next.players[0].hand).toEqual([]);
});
