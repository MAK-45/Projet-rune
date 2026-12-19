import { expect, it } from 'vitest';
import {
  createGame,
  IllegalAction,
  isPatriarchLying,
  type GameState,
} from '../../src/lib/engine';
import type { Place } from '../../src/lib/engine/types';
import { config, game, grant } from './fixtures';
import {
  engine,
  getLegalActions,
  play,
  prayAndFinish,
} from './intention-fixtures';

function preach(state: GameState, piece: string, at: Place = 1) {
  return play(state, { kind: 'preach', piece, at });
}
function targets(state: GameState) {
  return getLegalActions(state)
    .flatMap(({ decision: d }) =>
      d.kind === 'preach' && d.piece === '0:P' ? [d.at] : [],
    )
    .sort((a, b) => a - b);
}
it('A01 et A03 · alterne, accepte plusieurs poses ici et vérifie le seuil avant le coût', () => {
  let s = game();
  expect(targets(s)).toEqual([1, 2, 3, 4, 5, 6]);
  expect(getLegalActions(s)).toHaveLength(25);
  s = preach(s, '0:P');
  expect(getLegalActions(s)[0].actor).toBe(1);
  s = prayAndFinish(s);
  expect(() => preach(s, '0:P')).toThrow(IllegalAction);
  s = preach(preach(s, '0:1:a'), '0:2:a');
  expect(s.players[0].followers).toBe(2);
  expect(preach(s, '0:3:a', 4).players[0].followers).toBe(1);
  s = preach(s, '0:3:a');
  expect(s.players[0]).toMatchObject({ followers: 1, placements: 4 });
  expect(getLegalActions(s).map((a) => a.decision)).toEqual([{ kind: 'pray' }]);
});
it('A02 · respecte chaque seuil de Fidèles', () => {
  [0, 0, 0, 2, 2, 2, 3, 3, 3, 5, 5, 7, 7].forEach((minimum, i) => {
    const s = game();
    s.players[0].followers = minimum;
    expect(targets(s)).toContain(i + 1);
    if (minimum) {
      s.players[0].followers--;
      expect(targets(s)).not.toContain(i + 1);
    }
  });
});
it('A04 · ignore les joueurs ayant prié, même sans pose', () => {
  let s = prayAndFinish(createGame(config(['Mercure', 'Mars', 'Uranus'])));
  expect(isPatriarchLying(s, 0)).toBe(true);
  s = preach(preach(s, '1:P'), '2:P');
  expect(getLegalActions(s)[0].actor).toBe(1);
  s = prayAndFinish(s);
  s = preach(s, '2:1:a');
  expect(getLegalActions(s)[0].actor).toBe(2);
});
it('A05 · le Patriarche reste sur place et se relève à la Résolution', () => {
  let s = prayAndFinish(preach(game(), '0:P'));
  s = play(s, { kind: 'pray' });
  expect(isPatriarchLying(s, 0)).toBe(true);
  expect(isPatriarchLying(s, 1)).toBe(true);
  s = play(s, { kind: 'endTrade' });
  expect(s.pieces['0:P'].zone).toMatchObject({ kind: 'board', at: 1 });
  expect(isPatriarchLying(s, 0)).toBe(false);
  expect(isPatriarchLying(s, 1)).toBe(false);
});
it.each([0, 1, 2, 3, 4])(
  'A06 · %i Foule(s), au plus un bénéfice, sans dépense',
  (crowds) => {
    const initial = game();
    Object.assign(initial.players[0], { followers: 0, crowds });
    const s = play(initial, { kind: 'pray' });
    const choices = getLegalActions(s).flatMap(({ decision: d }) =>
      d.kind === 'prayerEffect' ? [d.at] : [],
    );
    expect(choices).toEqual(
      Array.from({ length: Math.min(9, 3 * crowds) }, (_, i) => i + 1),
    );
    if (!crowds) return;
    expect(play(s, { kind: 'skipPrayer' }).stack.at(-1)?.kind).toBe('trade');
    const after = play(s, { kind: 'prayerEffect', at: 1 });
    expect(after.players).toEqual(s.players);
    expect(after.contest).toBeNull();
    expect(() => play(after, { kind: 'prayerEffect', at: 1 })).toThrow(
      IllegalAction,
    );
  },
);
it('A06 · saute le bénéfice sans réalisation possible', () => {
  const s = game();
  s.players[0].crowds = 3;
  const e = engine(() => null);
  expect(
    e
      .applyAction(s, { actor: 0, revision: 0, decision: { kind: 'pray' } })
      .stack.at(-1)?.kind,
  ).toBe('trade');
});
it('P1 · chaque Personnalité ne lève que son seuil', () => {
  for (let at = 7; at <= 13; at++) {
    const s = game();
    grant(s, 0, 'P1-' + String(at).padStart(2, '0'));
    s.players[0].followers = 0;
    expect(targets(s)).toEqual([1, 2, 3, at]);
    s.players[0].placements = 3;
    expect(getLegalActions(s).map((a) => a.decision)).toEqual([
      { kind: 'pray' },
    ]);
  }
});
it('P2 · gratuité limitée au rang imprimé', () => {
  for (const free of [4, 5, 6])
    for (const rank of [4, 5, 6, 7]) {
      const s = game();
      grant(s, 0, 'P2-0' + free);
      Object.assign(s.players[0], { followers: 0, placements: rank - 1 });
      expect(targets(s)).toEqual(rank === free ? [1, 2, 3] : []);
      s.players[0].followers = 1;
      expect(preach(s, '0:P').players[0].followers).toBe(Number(rank === free));
    }
});
it.each([0, 1, 2])('P4 · Dîmes depuis le PJ avec %i Pièce(s)', (coins) => {
  const s = createGame(config(['Mars', 'Uranus', 'Mercure']));
  grant(s, 1, 'P4-03');
  grant(s, 2, 'P4-04');
  s.players[0].coins = coins;
  const after = preach(prayAndFinish(s), '0:P', 2);
  expect(after.players.map((p) => p.coins)).toEqual([
    0,
    5 + Number(coins === 2),
    5 + Number(coins > 0),
  ]);
});
it('P4 · aucune Dîme sur sa propre pose', () => {
  const s = game();
  grant(s, 0, 'P4-03');
  expect(preach(s, '0:P', 2).players[0].coins).toBe(5);
});

it('A06 · ne propose que le bénéfice réalisable et reprend les transactions après son exécution', () => {
  const s = game();
  s.players[0].crowds = 1;
  const e = engine((_, actor, at) =>
    at === 3
      ? (state) => ({
          state,
          events: [
            { code: 'benefit', values: [actor, at], audience: 'public' },
          ],
        })
      : null,
  );
  const prayer = e.applyAction(s, {
    actor: 0,
    revision: 0,
    decision: { kind: 'pray' },
  });
  const actions = e.getLegalActions(prayer);
  expect(actions.map((a) => a.decision)).toEqual([
    { kind: 'prayerEffect', at: 3 },
    { kind: 'skipPrayer' },
  ]);
  const result = e.resume(JSON.parse(JSON.stringify(prayer)), [actions[0]]);
  expect(result.events).toEqual([
    { code: 'benefit', values: [0, 3], audience: 'public' },
  ]);
  expect(result.state.stack.at(-1)).toEqual({ kind: 'trade', queue: [0] });
});

it('La prière adverse ne modifie aucun des treize accès du joueur restant', () => {
  for (const followers of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    const s = game();
    s.players[0].followers = followers;
    let active = preach(s, '0:1:a');
    active = prayAndFinish(active);
    for (const piece of ['0:2:a', '0:3:a', '0:P']) {
      const other = game();
      other.players[0].followers = followers;
      other.players[0].placements = active.players[0].placements;
      expect(targets(active)).toEqual(targets(other));
      expect(active.players[0].prayed).toBe(false);
      expect(active.players[1].prayed).toBe(true);
      if (!targets(active).length) break;
      active = preach(active, piece, targets(active).includes(8) ? 8 : 1);
    }
  }
});

it('A03 · chaque seuil est inclusif avant la dépense, même après la prière adverse', () => {
  for (const [i, minimum] of [
    0, 0, 0, 2, 2, 2, 3, 3, 3, 5, 5, 7, 7,
  ].entries()) {
    const at = (i + 1) as Place;
    const initial = game();
    initial.players[0].followers = Math.max(1, minimum);
    const s = preach(
      preach(prayAndFinish(preach(initial, '0:1:a')), '0:2:a'),
      '0:3:a',
    );
    expect(targets(s)).toContain(at);
    const next = preach(s, '0:P', at);
    expect(next.players[0].followers).toBe(initial.players[0].followers - 1);
    expect(next.pieces['0:P'].zone).toMatchObject({ kind: 'board', at });
    const below = structuredClone(s);
    below.players[0].followers--;
    expect(targets(below)).not.toContain(at);
  }
});
