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
const legal = (state: GameState) =>
  engine.getLegalActions(state).map((a) => a.decision);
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
  switch (card.slice(0, 2)) {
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
  }
  return s;
}

for (const effect of ['I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7']) {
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
        }
        expect(after.players[0].hand).not.toContain(card);
        expect(after.piles.intrigue).toEqual([...s.piles.intrigue, card]);
        expect(after.stack.at(-1)).toEqual({ kind: 'round', queue: [1] });
        expect(after.revision).toBe(
          ['I3', 'I6', 'I7'].includes(effect) ? 2 : 1,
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
