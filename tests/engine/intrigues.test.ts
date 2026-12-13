import { expect, it } from 'vitest';
import {
  createDecisionEngine,
  createGame,
  IllegalAction,
  placeRules,
  type Decision,
  type GameState,
} from '../../src/lib/engine';
import {
  localInfluence,
  patriarchStrength,
} from '../../src/lib/engine/influence';
import { bank } from '../../src/lib/engine/resources';
import { deal, round } from './card-fixtures';
import { config, frozen, grant, place } from './fixtures';
import { pass } from './place-fixtures';

const engine = createDecisionEngine(placeRules());
const play = (card: string): Decision => ({ kind: 'play', card });
const pick = (value: string): Decision => ({
  kind: 'pick',
  choice: { field: 'card', value },
});
const carrier = (value: string): Decision => ({
  kind: 'pick',
  choice: { field: 'piece', value },
});
const legal = (state: GameState) =>
  engine
    .getLegalActions(state)
    .map((a) => a.decision)
    .filter((d) => d.kind !== 'ability');
function act(initial: GameState, ...decisions: Decision[]) {
  return decisions.reduce(
    (state, decision) =>
      engine.applyAction(frozen(state), {
        actor: engine.getLegalActions(state)[0].actor,
        revision: state.revision,
        decision,
      }),
    initial,
  );
}

function setup(card: string) {
  const s = round();
  deal(s, 0, card);
  switch (card.slice(0, -1)) {
    case 'I1':
      s.players[1].coins = 9;
      break;
    case 'I2':
      place(s, '1:3:a');
      break;
    case 'I3':
      deal(s, 1, 'M1a', 'M1b');
      s.players[1].crowds = 1;
      s.pieces['1:1:a'].zone = { kind: 'altar', at: 10 };
      break;
    case 'I4':
    case 'I5':
      s.players[1].crowds = 2;
      s.pieces['1:1:a'].zone = { kind: 'altar', at: 6 };
      break;
    case 'I6':
      place(s, '1:1:a');
      deal(s, 1, 'M1a');
      break;
    case 'I7':
      grant(s, 1, 'P5');
      grant(s, 1, 'P6');
      break;
    case 'I8':
      s.pieces['1:2:a'].zone = { kind: 'altar', at: 6 };
      break;
    case 'I9':
      place(s, '1:P', 6, 6);
      break;
    case 'I10':
    case 'I11':
      place(s, '1:P');
      break;
  }
  return s;
}

for (const effect of [
  'I1',
  'I2',
  'I3',
  'I4',
  'I5',
  'I6',
  'I7',
  'I8',
  'I9',
  'I10',
  'I11',
]) {
  for (const copy of ['a', 'b', 'c', 'd']) {
    const card = effect + copy;
    for (const dark of [false, true]) {
      it(card + ' · ' + (dark ? 'Ténèbres' : 'Lumière'), () => {
        const s = setup(card);
        s.players[0].invocations = dark ? 1 : 0;
        if (!dark && (copy === 'c' || copy === 'd')) {
          expect(legal(s)).toEqual([pass]);
          expect(() => act(s, play(card))).toThrow(IllegalAction);
          return;
        }
        const next = act(s, play(card));
        let after = next;
        switch (effect) {
          case 'I1':
            expect(next.players.map((p) => p.coins)).toEqual([10, 4]);
            break;
          case 'I2':
            expect(localInfluence(next, 1, 6).influence).toBe(1);
            break;
          case 'I3':
            expect(legal(next)).toEqual([
              { kind: 'loseAltar', piece: '1:1:a' },
            ]);
            after = act(next, { kind: 'loseAltar', piece: '1:1:a' });
            expect(after.pieces['1:1:a'].zone.kind).toBe('stock');
            expect(after.players[1]).toMatchObject({ followers: 0, crowds: 0 });
            break;
          case 'I4':
            expect(next.players.map((p) => p.followers)).toEqual([0, 0]);
            break;
          case 'I5':
            expect(next.players.map((p) => p.crowds)).toEqual([0, 1]);
            break;
          case 'I6':
            after = act(next, { kind: 'give', card: 'M1a' });
            expect(after.players.map((p) => p.hand)).toEqual([['M1a'], []]);
            break;
          case 'I7':
            expect(legal(next)).toEqual([pick('P5'), pick('P6')]);
            expect(next.players[0].hand).toEqual([card]);
            after = act(next, pick('P5'));
            expect(after.players[0]).toMatchObject({
              privileges: ['P5'],
              followers: 3,
            });
            expect(after.players[1].privileges).toEqual(['P6']);
            break;
          case 'I8':
            expect(next.pieces['1:2:a'].zone.kind).toBe('stock');
            expect(next.pieces['0:1:a'].zone.kind).toBe('board');
            break;
          case 'I9':
            expect(legal(next)).toEqual([carrier('1:P')]);
            after = act(next, carrier('1:P'));
            expect(after.players[0].coins).toBe(11);
            expect(after.pieces['1:P'].zone.kind).toBe('ready');
            expect(bank(after)).toBe(bank(s));
            break;
          case 'I10':
            expect(next.contest?.blocked).toBe(true);
            expect(next.pieces).toEqual(s.pieces);
            break;
          case 'I11':
            expect(next.contest?.control).toBe(0);
            expect(next.pieces['0:1:a'].zone.kind).toBe('ready');
            expect(next.pieces['1:P'].zone.kind).toBe('ready');
            break;
        }
        expect(after.players[0].hand).not.toContain(card);
        expect(after.piles.intrigue).toEqual([...s.piles.intrigue, card]);
        expect(after.stack.at(-1)).toEqual({ kind: 'round', queue: [1] });
        expect(after.revision).toBe(
          ['I3', 'I6', 'I7', 'I9'].includes(effect) ? 2 : 1,
        );
      });
    }
  }
}

it('I1 · arrondi pair, maximum partagé et auteur seul en tête', () => {
  const s = setup('I1a');
  s.players[1].coins = 8;
  const after = act(s, play('I1a'));
  expect(after.players.map((p) => p.coins)).toEqual([9, 4]);
  expect(bank(after)).toBe(bank(s));
  const tie = setup('I1a');
  tie.players[1].coins = 5;
  expect(() => act(tie, play('I1a'))).toThrow(IllegalAction);
  const self = setup('I1a');
  self.players[0].coins = 10;
  grant(self, 0, 'P5');
  const played = act(self, play('I1a'));
  expect(played.players.map((p) => p.coins)).toEqual([10, 9]);
  expect(played.players[0].followers).toBe(3);
});

it('I2 et INT03 · baisse collective de 1 à 5 et réemploi du jeton 3 dans les deux ordres', () => {
  const s = round();
  deal(s, 0, 'I2a');
  place(s, '0:3:a');
  place(s, '0:5:a', 6, 6);
  place(s, '0:P');
  place(s, '1:2:a');
  place(s, '1:4:a');
  s.pieces['0:3:b'].zone = { kind: 'ready' };
  s.pieces['0:3:c'].zone = { kind: 'ritual' };
  const reversed = {
    ...s,
    pieces: Object.fromEntries(Object.entries(s.pieces).reverse()),
  };
  const after = act(s, play('I2a'));
  expect(act(reversed, play('I2a'))).toEqual(after);
  expect(after.pieces['0:P']).toEqual(s.pieces['0:P']);
  expect(after.pieces['0:3:a'].zone).toMatchObject({ at: 6, stake: 6 });
  expect(localInfluence(after, 0, 6).influence).toBe(7);
  expect(localInfluence(after, 1, 6).influence).toBe(3);
  expect(bank(after)).toBe(bank(s));
});
it('I2 · un seul jeton à 1 suffit, sa mise et son bonus restent intacts', () => {
  const s = round();
  deal(s, 0, 'I2a');
  s.pieces['0:1:a'].zone = { kind: 'board', at: 6, stake: 6, boost: 7 };
  expect(act(s, play('I2a')).pieces).toEqual(s.pieces);
});
it('I2 et INT03 · pénurie chez un seul joueur ou Patriarche seul, aucune défausse', () => {
  const s = round();
  deal(s, 0, 'I2a');
  place(s, '0:3:a');
  place(s, '1:2:a');
  s.pieces['1:1:b'].zone = { kind: 'ready' };
  s.pieces['1:1:c'].zone = { kind: 'ritual' };
  expect(() => act(s, play('I2a'))).toThrow(IllegalAction);
  expect(s.players[0].hand).toEqual(['I2a']);
  const empty = round();
  deal(empty, 0, 'I2a');
  place(empty, '0:1:a', 9);
  place(empty, '0:P');
  expect(legal(empty)).toEqual([pass]);
});

it('I3 · égalité avant sortie de main, Privilèges et Suprématie exclus', () => {
  const s = setup('I3a');
  deal(s, 0, 'M3a');
  grant(s, 0, 'P6');
  s.supremacy = { owner: 0, sinceTurn: 1, spent: false };
  expect(legal(s)).not.toContainEqual(play('I3a'));
  const self = round();
  deal(self, 0, 'I3a', 'M3a');
  deal(self, 1, 'M3b');
  const after = act(self, play('I3a'));
  expect(after.players.map((p) => p.followers)).toEqual([0, 2]);
  expect(after.stack.at(-1)).toEqual({ kind: 'round', queue: [1] });
});

it('I7 · maximum partagé ou rival sans Privilège, puis auteur seul premier', () => {
  const s = round();
  deal(s, 0, 'I7a');
  expect(legal(s)).toEqual([pass]);
  s.players[1].followers = 4;
  expect(legal(s)).toEqual([pass]);
  s.players[0].followers = 5;
  const after = act(s, play('I7a'));
  expect(after.players[0].privileges).toEqual([]);
  expect(after.piles.intrigue.at(-1)).toBe('I7a');
});
it('I7 et B11 · choix privé puis transfert immédiat avant le passif', () => {
  const s = setup('I7a');
  const pending = act(s, play('I7a'));
  expect(() => act(pending, pick('SUP'))).toThrow(IllegalAction);
  expect(patriarchStrength(pending, 1)).toBe(5);
  const after = act(pending, pick('P5'));
  expect(patriarchStrength(after, 0)).toBe(4);
  expect(patriarchStrength(after, 1)).toBe(4);
  expect(after.players[1].followers).toBe(2);
});

it.each(['I4a', 'I5a'])(
  '%s · seuls les présents subissent les pertes, même via un Autel',
  (card) => {
    const s = createGame(config(['Mercure', 'Mars', 'Uranus']));
    const prepared = round();
    s.contest = prepared.contest;
    s.stack = prepared.stack;
    deal(s, 0, card);
    s.players[0].followers = 1;
    Object.assign(s.players[1], { followers: 3, crowds: 2 });
    Object.assign(s.players[2], { followers: 4, crowds: 1 });
    expect(legal(s)).toEqual([pass]);
    place(s, '0:P');
    s.pieces['1:1:a'].zone = { kind: 'altar', at: 6 };
    const after = act(s, play(card));
    expect(after.players.map((p) => p.followers)).toEqual(
      card === 'I4a' ? [0, 1, 4] : [1, 3, 4],
    );
    expect(after.players.map((p) => p.crowds)).toEqual(
      card === 'I5a' ? [0, 1, 1] : [0, 2, 1],
    );
  },
);

it('I5 et V02 · perdre la quatrième Foule avant L13 empêche la victoire', () => {
  const s = round();
  deal(s, 0, 'I5a');
  s.players[0].crowds = 4;
  place(s, '1:P', 13);
  const after = act(
    s,
    play('I5a'),
    pass,
    { kind: 'declineEffect' },
    pass,
    pass,
  );
  expect(after.turn).toBe(2);
  expect(after.players[0].crowds).toBe(3);
  expect(after.outcome).toBeNull();
});

it('I8 · tous les Autels locaux sont détruits, les Autels antérieurs restent', () => {
  const s = setup('I8a');
  s.pieces['0:2:a'].zone = { kind: 'altar', at: 6 };
  s.pieces['1:3:a'].zone = { kind: 'altar', at: 4 };
  const after = act(s, play('I8a'));
  for (const id of ['0:2:a', '1:2:a'])
    expect(after.pieces[id].zone.kind).toBe('stock');
  expect(after.pieces['1:3:a'].zone).toEqual({ kind: 'altar', at: 4 });
});

it('I8 · un Autel ultérieur du célébrant bloque Vandalisme, un Autel local reste vulnérable', () => {
  const s = createGame(config(['Mercure', 'Mars', 'Uranus']));
  s.contest = round().contest;
  s.stack = round().stack;
  s.celebrating = 2;
  deal(s, 0, 'I8a');
  place(s, '1:P');
  expect(legal(s)).toEqual([pass]);
  s.pieces['2:1:a'].zone = { kind: 'altar', at: 6 };
  s.pieces['2:2:a'].zone = { kind: 'altar', at: 13 };
  expect(() => act(s, play('I8a'))).toThrow(IllegalAction);
  const allowed = structuredClone(s);
  allowed.pieces['2:2:a'].zone = { kind: 'stock' };
  expect(act(allowed, play('I8a')).pieces['2:1:a'].zone.kind).toBe('stock');
});

it('I9 et L2d · sans mise locale aucun choix, reprise privée avec banque vide', () => {
  const s = round();
  deal(s, 0, 'I9a');
  place(s, '1:2:a', 9, 9);
  expect(legal(s)).toEqual([pass]);
  place(s, '1:P', 6, 6);
  s.players[1].coins = 80;
  expect(bank(s)).toBe(0);
  const pending = act(s, play('I9a'));
  expect(pending.players).toEqual(s.players);
  expect(pending.pieces).toEqual(s.pieces);
  expect(() => act(pending, carrier('1:2:a'))).toThrow(IllegalAction);
  expect(() => act(pending, carrier('0:1:a'))).toThrow(IllegalAction);
  const result = engine.resume(
    JSON.parse(JSON.stringify(pending)),
    engine.getLegalActions(pending),
  );
  expect(result.state.players[0].coins).toBe(11);
  expect(bank(result.state)).toBe(0);
  expect(result.state.pieces['1:2:a'].zone).toMatchObject({ at: 9, stake: 9 });
  expect(result.state.pieces['1:P'].zone.kind).toBe('ready');
  expect(result.events.map((event) => event.code)).toEqual([
    'play',
    'claimStake',
  ]);
});

it('I10 · seconde Inquisition interdite, aucune Aumône ni Communauté, vainqueur maintenu', () => {
  const s = setup('I10a');
  grant(s, 0, 'P3-06');
  deal(s, 1, 'I10b');
  const blocked = act(s, play('I10a'));
  expect(legal(blocked)).toEqual([pass]);
  expect(() => act(blocked, play('I10b'))).toThrow(IllegalAction);
  const next = act(blocked, pass);
  expect(next.turn).toBe(2);
  expect(next.first).toBe(1);
  expect(next.players.map((p) => p.coins)).toEqual([5, 5]);
  expect(next.players[1].hand).toEqual(['I10b']);
  expect(next.contest).toBeNull();
});

it('C10 · Inquisition puis contrôle par un absent, sans bénéfice ni Aumône', () => {
  const s = createGame(config(['Mercure', 'Mars', 'Uranus']));
  s.contest = round().contest;
  s.stack = [
    { kind: 'scan', next: 7 },
    { kind: 'cleanup' },
    { kind: 'round', queue: [0, 1, 2] },
  ];
  s.pieces['0:1:a'].zone = { kind: 'altar', at: 6 };
  grant(s, 0, 'P3-06');
  grant(s, 1, 'P5');
  deal(s, 1, 'I10a');
  deal(s, 2, 'I11a');
  const next = act(s, pass, play('I10a'), play('I11a'));
  expect(next.first).toBe(2);
  expect(next.turn).toBe(2);
  expect(next.players[1].followers).toBe(3);
  expect(next.players.map((p) => p.coins)).toEqual([5, 5, 5]);
  expect(next.piles.intrigue.slice(-2)).toEqual(['I10a', 'I11a']);
});

it('I11 · un absent renvoie les Prêtres, puis un second contrôle gagne sur Autel seul', () => {
  const s = round();
  s.pieces['0:1:a'].zone = { kind: 'ready' };
  place(s, '1:P');
  place(s, '1:1:a');
  place(s, '0:2:a', 8);
  s.pieces['1:2:a'].zone = { kind: 'altar', at: 6 };
  deal(s, 0, 'I11a');
  deal(s, 1, 'I11b');
  const first = act(s, play('I11a'));
  expect(first.contest?.control).toBe(0);
  expect(first.pieces['1:P'].zone.kind).toBe('ready');
  expect(first.pieces['1:1:a'].zone.kind).toBe('ready');
  expect(first.pieces['1:2:a'].zone.kind).toBe('altar');
  expect(first.pieces['0:2:a'].zone).toEqual(s.pieces['0:2:a'].zone);
  const second = act(first, play('I11b'));
  expect(second.contest?.result?.winner).toBe(1);
  expect(second.lastWinner).toBe(1);
  const later = act(second, { kind: 'takeEffect', at: 6 });
  expect(later.players[1].coins).toBe(11);
  expect(later.contest).toMatchObject({ at: 8, control: null, blocked: false });
});

it('C04 et L2d · contrôle prioritaire sur le porteur et le Calice, mise à la banque', () => {
  const s = round();
  s.contest!.invert = true;
  s.players[1].followers = 3;
  s.pieces['0:1:a'].zone = { kind: 'ready' };
  s.pieces['1:1:a'].zone = { kind: 'board', at: 6, stake: 6, boost: 7 };
  deal(s, 0, 'I11a');
  const controlled = act(s, play('I11a'));
  expect(controlled.pieces['1:1:a'].zone).toEqual({ kind: 'ready' });
  expect(bank(controlled)).toBe(bank(s) + 6);
  expect(controlled.players[1].followers).toBe(3);
  const scored = act(controlled, pass);
  expect(scored.contest?.result).toMatchObject({ winner: 0, eligible: [] });
  expect(
    act(scored, { kind: 'takeEffect', at: 6 }).players.map((p) => p.coins),
  ).toEqual([11, 5]);
});

it('C05 · après le départ du dernier Prêtre, seul un contrôle donne un vainqueur', () => {
  const s = round();
  deal(s, 0, 'M4a');
  deal(s, 1, 'I11a');
  const empty = act(s, play('M4a'), carrier('0:1:a'));
  expect(empty.contest?.at).toBe(6);
  const noWinner = act(empty, pass);
  expect(noWinner.first).toBe(0);
  expect(noWinner.players.map((p) => p.coins)).toEqual([12, 5]);
  const controlled = act(empty, play('I11a'));
  expect(controlled.contest?.result?.winner).toBe(1);
});

it.each([2, 13] as const)(
  'I11 · aucune dispense des conditions du Lieu %i',
  (at) => {
    const s = round();
    s.contest!.at = at;
    s.stack[0] = { kind: 'scan', next: at + 1 };
    place(s, '0:1:a', at);
    deal(s, 1, 'I11a');
    const next = act(s, pass, play('I11a'));
    expect(next.first).toBe(1);
    expect(next.turn).toBe(2);
    expect(next.players[1]).toMatchObject({ coins: 5, invocations: 0 });
  },
);
