import { it, expect } from 'vitest';
import { openTurn, IllegalAction, placeEffect } from '../../src/lib/engine';
import { replaceTop } from '../../src/lib/engine/frames';
import {
  localInfluence,
  patriarchStrength,
} from '../../src/lib/engine/influence';
import { takeSupremacy } from '../../src/lib/engine/supremacy';
import { lose } from '../../src/lib/engine/resources';
import { game, checked, place, grant } from './fixtures';
import { scenario, pray, end, pass } from './place-fixtures';

function opening(owner: 0 | 1 = 0) {
  const s = checked(takeSupremacy(game(), owner));
  return openTurn({ ...s, turn: 2 });
}
it.each(['miracles', 'intrigues'] as const)(
  'A09 · piocher les %s du dessus sans divulguer la main',
  (reward) => {
    const s = opening(1);
    const r = scenario(s);
    const family = reward === 'miracles' ? 'miracle' : 'intrigue';
    const count = family === 'miracle' ? 4 : 3;
    expect(r.actor()).toBe(1);
    const events = r.play({ kind: 'celebrate', reward });
    expect(r.state.players[1].hand).toEqual(s.piles[family].slice(0, count));
    expect(r.state.piles[family]).toEqual(s.piles[family].slice(count));
    expect(events).toEqual([
      { code: 'celebrate', values: [1, reward], audience: 'public' },
    ]);
    expect(r.actor()).toBe(0);
  },
);
it('A09 · gains de ressources et cinq valeurs de jeton', () => {
  const s = opening();
  for (const reward of ['followers', 'coins'] as const) {
    const r = scenario(s);
    r.play({ kind: 'celebrate', reward });
    expect(r.state.players[0][reward]).toBe(reward === 'coins' ? 25 : 5);
    expect(r.state.supremacy?.spent).toBe(true);
    expect(r.state.celebrating).toBe(0);
    expect(r.actor()).toBe(1);
  }
  for (const rank of [1, 2, 3, 4, 5] as const) {
    const r = scenario(s);
    r.play({ kind: 'celebrate', reward: 'priest', rank });
    expect(
      r.state.pieces['0:' + rank + ':' + (rank <= 3 ? 'b' : 'a')].zone.kind,
    ).toBe('ready');
  }
});
it('A09 · retirer les gains impossibles et plafonner les autres', () => {
  const s = opening();
  for (const copy of ['a', 'b', 'c'])
    s.pieces['0:5:' + copy].zone = { kind: 'ready' };
  s.players[0].followers = 8;
  s.players[1].coins = 95;
  s.players[1].hand = [
    ...s.piles.miracle.splice(1),
    ...s.piles.intrigue.splice(0),
  ];
  const r = scenario(s);
  expect(() =>
    r.play({ kind: 'celebrate', reward: 'priest', rank: 5 }),
  ).toThrow(IllegalAction);
  expect(() => r.play({ kind: 'celebrate', reward: 'coins' })).toThrow(
    IllegalAction,
  );
  expect(() => r.play({ kind: 'celebrate', reward: 'intrigues' })).toThrow(
    IllegalAction,
  );
  r.play({ kind: 'celebrate', reward: 'miracles' });
  expect(r.state.players[0].hand).toEqual(s.piles.miracle);
  const other = scenario(s);
  other.play({ kind: 'celebrate', reward: 'followers' });
  expect(other.state.players[0].followers).toBe(9);
});
it('A09 · décliner conserve la carte et la priorité du PJ', () => {
  const r = scenario(opening(1));
  r.play({ kind: 'declineCelebration' });
  expect(r.state.stack).toEqual([{ kind: 'intention', queue: [0, 1] }]);
  expect(r.state.supremacy?.spent).toBe(false);
  expect(openTurn({ ...r.state, turn: 3 }).stack.at(-1)).toEqual({
    kind: 'celebration',
    queue: [1],
  });
});
it('A10 · carte neuve, retournée puis reprise à un autre joueur', () => {
  const r = scenario(opening());
  r.play({ kind: 'celebrate', reward: 'coins' });
  expect(patriarchStrength(r.state, 0)).toBe(9);
  const later = openTurn({ ...r.state, turn: 3, celebrating: null });
  expect(later.stack.at(-1)?.kind).toBe('intention');
  expect(placeEffect(later, 0, 4)).toBeNull();
  const lost = checked(takeSupremacy(later, 1));
  const regained = checked(takeSupremacy(lost, 0));
  expect(openTurn(regained).stack.at(-1)?.kind).toBe('intention');
  expect(openTurn({ ...regained, turn: 4 }).stack.at(-1)?.kind).toBe(
    'celebration',
  );
});
it('A11 · les Autels persistent, la perte du Forum ne réintègre pas le célébrant', () => {
  const s = opening();
  s.pieces['0:1:a'].zone = { kind: 'altar', at: 3 };
  s.pieces['0:2:a'].zone = { kind: 'altar', at: 4 };
  s.pieces['0:3:a'].zone = { kind: 'altar', at: 6 };
  grant(s, 0, 'P3-06');
  const r = scenario(s);
  r.play(
    { kind: 'celebrate', reward: 'followers' },
    { kind: 'preach', piece: '1:1:a', at: 4 },
    { kind: 'preach', piece: '1:2:a', at: 6 },
    pray,
    end,
  );
  expect(r.state.contest?.at).toBe(4);
  expect(r.actor()).toBe(1);
  r.play(pass, { kind: 'takeEffect', at: 4 });
  expect(r.state.supremacy).toEqual({ owner: 1, sinceTurn: 2, spent: false });
  expect(r.state.celebrating).toBe(0);
  expect(r.state.contest?.at).toBe(6);
  expect(r.actor()).toBe(1);
  expect(r.play(pass, { kind: 'takeEffect', at: 6 }).at(-1)?.code).toBe('end');
  expect(r.state.players.map((p) => p.coins)).toEqual([5, 11]);
  expect(r.state.pieces['0:1:a'].zone.kind).toBe('altar');
});
it('A12 · le célébrant reste présent pour les pertes et les réponses imposées', () => {
  const s = opening();
  s.players[0].crowds = 1;
  s.pieces['0:1:a'].zone = { kind: 'altar', at: 3 };
  place(s, '1:1:a', 3);
  // Doubles des effets adverses, en attendant les étapes 3.14 et 3.16.
  const r = scenario(
    s,
    (state, actor) =>
      localInfluence(state, 0, 3).present
        ? [
            {
              decision: { kind: 'ability', id: 'forced' },
              apply(current) {
                const after = checked(lose(current, 0, 'crowds', 1));
                return {
                  state: {
                    ...after,
                    stack: [
                      ...after.stack,
                      { kind: 'give', queue: [0], to: actor, handOnly: false },
                    ],
                  },
                  events: [],
                };
              },
            },
          ]
        : [],
    (state, frame, actor) => {
      if (frame.kind !== 'give') return [];
      const card = state.players[actor].hand[0];
      return [
        {
          decision: { kind: 'give', card },
          apply(current) {
            const after = structuredClone(replaceTop(current));
            after.players[frame.to].hand.push(
              after.players[actor].hand.shift()!,
            );
            return { state: after, events: [] };
          },
        },
      ];
    },
  );
  r.play({ kind: 'celebrate', reward: 'miracles' }, pray, end, {
    kind: 'ability',
    id: 'forced',
  });
  expect(r.state.players[0].crowds).toBe(0);
  expect(r.actor()).toBe(0);
  r.play({ kind: 'give', card: r.state.players[0].hand[0] });
  expect(r.state.players.map((p) => p.hand.length)).toEqual([3, 1]);
  expect(r.actor()).toBe(1);
});
