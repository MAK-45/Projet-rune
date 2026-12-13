import { expect, it } from 'vitest';
import {
  IllegalAction,
  placeEffect,
  type GameState,
  type Decision,
} from '../../src/lib/engine';
import { patriarchStrength } from '../../src/lib/engine/influence';
import { lose } from '../../src/lib/engine/resources';
import type { Place } from '../../src/lib/engine/types';
import { game, place, grant, checked } from './fixtures';
import { scenario, pray, end, pass } from './place-fixtures';

function start(s: GameState, at: Place, prayer: boolean) {
  if (prayer) s.players[0].crowds = at >= 7 ? 3 : 2;
  else {
    place(s, '0:P', at);
    place(s, '1:1:a', at);
  }
  const r = scenario(s);
  if (prayer) r.play(pray, { kind: 'prayerEffect', at });
  else r.play(pray, end, pray, end, pass, pass, { kind: 'takeEffect', at });
  return r;
}
for (const prayer of [false, true]) {
  const mode = prayer ? 'Prière' : 'victoire';
  it('L1 · sommet secret et Aumône en cas de défaite · ' + mode, () => {
    const s = game();
    const pile = s.piles.miracle;
    pile.unshift(...pile.splice(pile.indexOf('M2a'), 1));
    const r = start(s, 1, prayer);
    expect(r.state.players[0].hand).toEqual(['M2a']);
    expect(r.state.piles.miracle).toEqual(pile.slice(1));
    expect(r.state.players[1].coins).toBe(prayer ? 5 : 6);
  });
  it('L3 · plafond et hausse immédiate de la force · ' + mode, () => {
    const s = game();
    s.players[0].followers = 8;
    const r = start(s, 3, prayer);
    expect(patriarchStrength(r.state, 0)).toBe(9);
    expect(placeEffect(r.state, 0, 3)).toBeNull();
  });
  it('L4 et T01 · transfert et recalcul des deux Patriarches · ' + mode, () => {
    const s = game();
    grant(s, 0, 'P5');
    grant(s, 0, 'P6');
    s.supremacy = { owner: 1, sinceTurn: 1, spent: true };
    expect(patriarchStrength(s, 0)).toBe(5);
    expect(patriarchStrength(s, 1)).toBe(9);
    const r = start(s, 4, prayer);
    expect(r.state.supremacy).toEqual({ owner: 0, sinceTurn: 1, spent: false });
    expect(patriarchStrength(r.state, 0)).toBe(12);
    expect(patriarchStrength(r.state, 1)).toBe(2);
    expect(
      patriarchStrength(checked(lose(r.state, 0, 'followers', 1)), 0),
    ).toBe(11);
    expect(placeEffect(r.state, 0, 4)).toBeNull();
  });
  it('L5 · gain d’un jeton disponible et reprise · ' + mode, () => {
    const r = start(game(), 5, prayer);
    r.play({ kind: 'pick', choice: { field: 'variant', value: 'gain' } });
    expect(r.state.pieces['0:1:b'].zone.kind).toBe('ready');
    expect(r.state.stack.at(-1)?.kind).toBe(prayer ? 'trade' : 'intention');
    expect(r.state.players[1].coins).toBe(prayer ? 5 : 7);
  });
  it('L6 · gain de six Pièces · ' + mode, () => {
    const r = start(game(), 6, prayer);
    expect(r.state.players.map((p) => p.coins)).toEqual([11, prayer ? 5 : 7]);
  });
}
it('L1 · pile épuisée, aucun choix, passage automatique au nettoyage', () => {
  const s = game();
  s.players[1].hand = s.piles.miracle.splice(0);
  place(s, '0:P', 1);
  const r = scenario(s);
  expect(r.play(pray, end, pray, end, pass, pass).at(-1)?.code).toBe('end');
  expect(r.state.players[0].hand).toEqual([]);
});
it('L6 · dernier stock de deux Pièces, puis banque vide', () => {
  const s = game();
  s.players[1].coins = 93;
  const r = start(s, 6, true);
  expect(r.state.players[0].coins).toBe(7);
  expect(placeEffect(r.state, 0, 6)).toBeNull();
});
const raise: Decision = {
  kind: 'pick',
  choice: { field: 'variant', value: 'upgrade' },
};
it.each([true, false])(
  'L5 · hausse après sauvegarde, sur place = %s',
  (here) => {
    const s = game();
    if (here) place(s, '0:2:a', 5);
    place(s, '0:1:a', 4);
    s.pieces['0:3:a'].zone = { kind: 'ritual' };
    place(s, '1:2:a', 5);
    const r = start(s, 5, true);
    r.play(raise);
    expect(r.state.pieces).toEqual(s.pieces);
    const saved = scenario(JSON.parse(JSON.stringify(r.state)));
    expect(saved.legal().map((a) => a.decision)).toEqual([
      { kind: 'pick', choice: { field: 'piece', value: '0:2:a' } },
    ]);
    expect(() =>
      saved.play({ kind: 'pick', choice: { field: 'piece', value: '0:P' } }),
    ).toThrow(IllegalAction);
    saved.play({ kind: 'pick', choice: { field: 'piece', value: '0:2:a' } });
    expect(saved.state.pieces['0:2:a'].zone.kind).toBe('stock');
    expect(saved.state.pieces['0:3:b'].zone).toEqual(s.pieces['0:2:a'].zone);
    expect(saved.state.stack.at(-1)?.kind).toBe('trade');
  },
);
it('L5 · sans jeton de remplacement, aucune hausse sans suite', () => {
  const s = game();
  for (const id of ['0:1:a', '0:3:a', '0:3:b', '0:3:c']) place(s, id, 7);
  const r = start(s, 5, true);
  expect(() => r.play(raise)).toThrow(IllegalAction);
  const empty = structuredClone(s);
  place(empty, '0:1:b', 7);
  place(empty, '0:1:c', 7);
  expect(placeEffect(empty, 0, 5)).toBeNull();
});
it('L5 · Communauté après refus, la hausse remplace l’Aumône', () => {
  const s = game();
  grant(s, 1, 'P3-05');
  place(s, '0:3:a', 5);
  place(s, '1:2:a', 5);
  const r = scenario(s);
  r.play(
    pray,
    end,
    pray,
    end,
    pass,
    pass,
    { kind: 'declineEffect' },
    { kind: 'takeEffect', at: 5 },
    raise,
    { kind: 'pick', choice: { field: 'piece', value: '1:2:a' } },
  );
  expect(r.state.players[1].coins).toBe(5);
  expect(r.state.pieces['1:3:b'].zone.kind).toBe('ready');
});
it.each([1, 3, 6] as const)(
  'L%i · le bénéfice de Communauté remplace son Aumône',
  (at) => {
    const s = game();
    grant(s, 1, 'P3-0' + at);
    place(s, '0:3:a', at);
    place(s, '1:1:a', at);
    const r = scenario(s);
    r.play(pray, end, pray, end, pass, pass, { kind: 'takeEffect', at });
    expect(r.actor()).toBe(1);
    r.play({ kind: 'takeEffect', at });
    expect(r.state.players[1].coins).toBe(at === 6 ? 11 : 5);
    expect(r.state.players[1].followers).toBe(at === 3 ? 3 : 2);
    expect(r.state.players[1].hand).toEqual(
      at === 1 ? [s.piles.miracle[1]] : [],
    );
  },
);
it('L1 · la dernière carte va au vainqueur et le détenteur de P3 reçoit son Aumône', () => {
  const s = game();
  grant(s, 1, 'P3-01');
  s.players[0].hand = s.piles.miracle.splice(1);
  place(s, '0:3:a', 1);
  place(s, '1:1:a', 1);
  const r = scenario(s);
  const events = r.play(pray, end, pray, end, pass, pass, {
    kind: 'takeEffect',
    at: 1,
  });
  expect(events.at(-1)?.code).toBe('end');
  expect(r.state.piles.miracle).toEqual([]);
  expect(r.state.players[1].coins).toBe(6);
  expect(r.state.players[1].hand).toEqual([]);
});

const price = (value: number): Decision => ({
  kind: 'pick',
  choice: { field: 'amount', value },
});
const target = (value: string): Decision => ({
  kind: 'pick',
  choice: { field: 'piece', value },
});

for (const cost of [5, 11]) {
  for (const prayer of [true, false]) {
    const mode = prayer ? 'Prière' : 'victoire';
    it(
      'L8 · ' + mode + ' à ' + cost + ' Pièces, reprise avant le paiement',
      () => {
        const s = game();
        s.players[0].coins = 11;
        if (!prayer) place(s, '0:1:a', 8);
        const r = start(s, 8, prayer);
        const events = r.play(price(cost));
        expect(events[0].audience).toEqual([0]);
        expect(r.state.players[0].coins).toBe(11);
        const resumed = scenario(JSON.parse(JSON.stringify(r.state)));
        resumed.play(target('0:1:a'));
        expect(resumed.state.players[0].coins).toBe(11 - cost);
        expect(resumed.state.pieces['0:1:a'].zone.kind).toBe('stock');
        expect(
          resumed.state.pieces[cost === 5 ? '0:3:b' : '0:5:a'].zone.kind,
        ).toBe('ready');
        expect(resumed.state.players[1].coins).toBe(prayer ? 5 : 7);
      },
    );
    it(
      'L9 · ' + mode + ' à ' + cost + ' Pièces, plafond de neuf Fidèles',
      () => {
        const s = game();
        Object.assign(s.players[0], { coins: 11, followers: 6 });
        const r = start(s, 9, prayer);
        r.play(price(cost));
        expect(r.state.players[0]).toMatchObject({
          coins: 11 - cost,
          followers: cost === 5 ? 8 : 9,
        });
        expect(r.state.players[1].coins).toBe(prayer ? 5 : 7);
      },
    );
  }
}

it('L8 et T03 · seules les hausses réalisables sont proposées', () => {
  const s = game();
  s.players[0].coins = 11;
  place(s, '0:2:a', 9);
  s.pieces['0:3:a'].zone = { kind: 'ritual' };
  place(s, '1:2:a', 8);
  for (const id of ['0:5:a', '0:5:b', '0:5:c'])
    s.pieces[id].zone = { kind: 'ready' };
  const r = start(s, 8, true);
  expect(r.legal().map((a) => a.decision)).toEqual([price(5)]);
  expect(() => r.play(price(11))).toThrow(IllegalAction);
  r.play(price(5));
  expect(r.legal().map((a) => a.decision)).toEqual([target('0:1:a')]);
  for (const id of ['0:P', '0:5:a', '0:2:a', '0:3:a', '1:2:a'])
    expect(() => r.play(target(id))).toThrow(IllegalAction);
  expect(r.state.players[0].coins).toBe(11);
  expect(r.state.pieces).toEqual(s.pieces);
  const blocked = structuredClone(s);
  place(blocked, '0:1:a', 9);
  blocked.pieces['0:4:a'].zone = { kind: 'ready' };
  expect(placeEffect(blocked, 0, 8)).toBeNull();
});

it('L8 et T04 · hausse plafonnée et remplacement automatique du support d’Autel', () => {
  const s = game();
  s.pieces['0:5:a'].zone = { kind: 'altar', at: 6 };
  place(s, '0:5:b', 10);
  place(s, '0:5:c', 11);
  place(s, '0:4:a', 8, 8);
  const r = start(s, 8, true);
  r.play(price(5), target('0:4:a'));
  expect(r.state.pieces['0:5:a'].zone).toEqual({
    kind: 'board',
    at: 8,
    stake: 8,
    boost: 0,
  });
  expect(r.state.pieces['0:1:b'].zone).toEqual({ kind: 'altar', at: 6 });
  expect(r.state.players[0].coins).toBe(0);
});

it.each([8, 9] as const)(
  'L%i · aucun bénéfice sous cinq Pièces, seul le tarif abordable à dix',
  (at) => {
    const s = game();
    s.players[0].coins = 4;
    expect(placeEffect(s, 0, at)).toBeNull();
    s.players[0].coins = 10;
    const r = start(s, at, true);
    expect(r.legal().map((a) => a.decision)).toEqual([price(5)]);
    expect(() => r.play(price(11))).toThrow(IllegalAction);
  },
);
it('L9 · impossible de payer sans gain', () => {
  const s = game();
  s.players[0].followers = 9;
  expect(placeEffect(s, 0, 9)).toBeNull();
});
it.each([8, 9] as const)(
  'L%i · le paiement par Communauté remplace l’Aumône',
  (at) => {
    const s = game();
    grant(s, 1, 'P3-0' + at);
    place(s, '0:3:a', at);
    place(s, '1:1:a', at);
    const r = scenario(s);
    r.play(
      pray,
      end,
      pray,
      end,
      pass,
      pass,
      { kind: 'declineEffect' },
      { kind: 'takeEffect', at },
      price(5),
    );
    if (at === 8) r.play(target('1:1:a'));
    expect(r.state.players[1].coins).toBe(0);
    expect(r.state.players[1].followers).toBe(at === 9 ? 4 : 2);
  },
);
