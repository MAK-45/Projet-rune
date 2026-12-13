import { expect, it } from 'vitest';
import { IllegalAction, type Decision } from '../../src/lib/engine';
import { game, grant, place } from './fixtures';
import { scenario, pray, end, pass } from './place-fixtures';

const accept: Decision = { kind: 'takeEffect', at: 11 };

function noble(cards: string[], community = false) {
  const s = game();
  s.players[1].hand = s.piles.intrigue.filter((id) => !cards.includes(id));
  s.piles.intrigue = cards;
  grant(s, 0, 'P5');
  if (community) grant(s, 1, 'P3-11');
  place(s, '0:3:a', 11);
  place(s, '1:1:a', 11);
  const r = scenario(s);
  r.play(pray, end, pray, end, pass, pass);
  return r;
}

it('L11 · choix privé obligatoire, reprise et retour au sommet sans passif', () => {
  const r = noble(['I1a', 'I2a', 'I3a']);
  const events = r.play(accept);
  expect(events).toEqual([
    { code: 'placeEffect', values: [0, 11], audience: 'public' },
    { code: 'drawIntrigues', values: ['I1a', 'I2a'], audience: [0] },
  ]);
  expect(r.state.players[0].hand).toEqual([]);
  expect(r.state.piles.intrigue).toEqual(['I3a']);
  const saved = scenario(JSON.parse(JSON.stringify(r.state)));
  expect(saved.legal().map((a) => a.decision)).toEqual([
    { kind: 'keep', card: 'I1a' },
    { kind: 'keep', card: 'I2a' },
  ]);
  expect(() => saved.play(pass)).toThrow(IllegalAction);
  expect(() => saved.play({ kind: 'keep', card: 'I3a' })).toThrow(
    IllegalAction,
  );
  const after = saved.play({ kind: 'keep', card: 'I2a' });
  expect(after[0]).toEqual({ code: 'keep', values: ['I2a'], audience: [0] });
  expect(
    after.filter((e) => e.audience === 'public').flatMap((e) => e.values),
  ).not.toContain('I2a');
  expect(saved.state.piles.intrigue).toEqual(['I1a', 'I3a']);
  expect(saved.state.players[0]).toMatchObject({ hand: ['I2a'], followers: 2 });
  expect(saved.state.players[1].coins).toBe(8);
});

it('L11 · une seule Intrigue est acquise sans choix intermédiaire', () => {
  const r = noble(['I4d']);
  const revision = r.state.revision;
  r.play(accept);
  expect(r.state.revision).toBe(revision + 1);
  expect(r.state.players[0].hand).toEqual(['I4d']);
  expect(r.state.piles.intrigue).toEqual([]);
});
it('L11 · pile vide, refus automatique et Aumône conservée', () => {
  const r = noble([], true);
  expect(r.state.contest).toBeNull();
  expect(r.state.players[1].coins).toBe(8);
  expect(() => r.play(accept)).toThrow(IllegalAction);
});
it('L11 et P3 · la seconde pioche reprend la carte écartée, sans exposer la première main', () => {
  const r = noble(['I1a', 'I2a', 'I3a'], true);
  r.play(accept, { kind: 'keep', card: 'I1a' });
  expect(r.actor()).toBe(1);
  const events = r.play(accept);
  expect(events[1]).toEqual({
    code: 'drawIntrigues',
    values: ['I2a', 'I3a'],
    audience: [1],
  });
  r.play({ kind: 'keep', card: 'I3a' });
  expect(r.state.piles.intrigue).toEqual(['I2a']);
  expect(r.state.players[1].hand.at(-1)).toBe('I3a');
  expect(r.state.players[1].coins).toBe(5);
});
