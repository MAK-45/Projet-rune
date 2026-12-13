import { expect, it } from 'vitest';
import { IllegalAction, type Decision } from '../../src/lib/engine';
import { patriarchStrength } from '../../src/lib/engine/influence';
import {
  ability,
  act,
  engine,
  legal,
  pick,
  setup,
  verify,
} from './ability-fixtures';
import { deal } from './card-fixtures';
import { grant, place } from './fixtures';

const give = (card: string): Decision => ({ kind: 'give', card });
const card = (value: string) => pick(value, 'card');

it('S1 conserve mise et bonus, le sacrifice ne devient pas un Rituel', () => {
  const s = setup('Saturne');
  place(s, '0:4:a', 6, 6);
  const zone = s.pieces['0:4:a'].zone;
  if (zone.kind === 'board') zone.boost = 2;
  const pending = act(structuredClone(s), ability('S1'), pick('0:3:a'));
  expect(pending.pieces).toEqual(s.pieces);
  expect(() => act(pending, pick('1:P'))).toThrow(IllegalAction);
  const next = verify(s, 'S1', pick('0:3:a'), pick('0:4:a'));
  expect(next.pieces['0:3:a'].zone.kind).toBe('stock');
  expect(next.pieces['0:5:a'].zone).toEqual(zone);
  expect(act(JSON.parse(JSON.stringify(pending)), pick('0:4:a'))).toEqual(next);
});

it('S1 écarte les sacrifices sans cible réalisable et le Patriarche', () => {
  const s = setup('Saturne');
  place(s, '0:3:a');
  for (const id of ['0:5:a', '0:5:b', '0:5:c']) place(s, id, 7);
  expect(legal(act(structuredClone(s), ability('S1')))).toEqual([
    pick('0:1:a'),
  ]);
  place(s, '0:1:a', 7);
  expect(legal(s)).not.toContainEqual(ability('S1'));
});

it.each([true, false])(
  'S2 construit et sacrifie les jetons disponibles (présents %s)',
  (withTokens) => {
    const s = setup('Saturne');
    s.players[0].followers = 5;
    place(s, '0:2:a');
    const ids = ['0:1:a', '0:3:a'];
    if (!withTokens) for (const id of ids) place(s, id, 7);
    const next = verify(s, 'S2', pick('0:2:a'));
    expect(next.players[0].followers).toBe(0);
    expect(next.pieces['0:2:a'].zone).toEqual({ kind: 'altar', at: 6 });
    expect(next.pieces['0:P'].zone.kind).toBe('ready');
    for (const id of ids)
      expect(next.pieces[id].zone.kind).toBe(withTokens ? 'stock' : 'board');
  },
);

it('S2 ne facture rien sans cinq Fidèles ou si un Autel existe déjà', () => {
  const s = setup('Saturne');
  place(s, '0:2:a');
  s.players[0].followers = 4;
  expect(legal(s)).not.toContainEqual(ability('S2'));
  s.players[0].followers = 5;
  s.pieces['0:1:a'].zone = { kind: 'altar', at: 6 };
  expect(legal(s)).not.toContainEqual(ability('S2'));
});

it('S3 préserve l’ordre, plafonne le gain et prélève sept même chez Saturne', () => {
  const s = setup('Saturne', true);
  s.players[0].followers = 8;
  s.players.forEach((p, i) => (p.coins = [7, 6, 13, 0][i]));
  deal(s, 0, 'M1a');
  expect(legal(s)).not.toContainEqual(ability('S3'));
  deal(s, 0, 'M1b');
  const pending = act(structuredClone(s), ability('S3'), card('M1b'));
  expect(pending.players).toEqual(s.players);
  expect(legal(pending)).toEqual([card('M1a')]);
  const next = verify(s, 'S3', card('M1b'), card('M1a'));
  expect(next.piles.miracle.slice(-2)).toEqual(['M1b', 'M1a']);
  expect(next.players[0].followers).toBe(9);
  expect(next.players.map((p) => p.coins)).toEqual([0, 6, 6, 0]);
});

it('S3 SUP et P5 sont défaussées sans conserver de bonus', () => {
  const s = setup('Saturne', true);
  grant(s, 0, 'P5');
  s.supremacy = { owner: 0, sinceTurn: 1, spent: true };
  const next = act(s, ability('S3'), card('SUP'), card('P5'));
  expect(next.supremacy).toBeNull();
  expect(next.piles.privilege.at(-1)).toBe('P5');
  expect(patriarchStrength(next, 0)).toBe(4);
});

it('S4 A12 impose le don au célébrant et ignore les Ténèbres', () => {
  const s = setup('Saturne', true);
  s.players[0].followers = 5;
  s.players[2].invocations = 1;
  s.players[1].crowds = s.players[2].crowds = 1;
  s.celebrating = 1;
  s.stack[2] = { kind: 'round', queue: [0, 2, 3] };
  s.supremacy = { owner: 1, sinceTurn: 1, spent: true };
  deal(s, 2, 'M2a');
  const pending = verify(s, 'S4');
  expect(pending.players.map((p) => p.crowds)).toEqual([0, 0, 1, 0]);
  expect(pending.players[0].followers).toBe(0);
  expect(legal(pending)).toEqual([give('SUP')]);
  const next = act(pending, give('SUP'));
  expect(next.supremacy).toEqual({ owner: 0, sinceTurn: s.turn, spent: false });
  expect(next.celebrating).toBe(1);
  expect(next.players[2].hand).toEqual(['M2a']);
  expect(engine.getLegalActions(next)[0].actor).toBe(2);
});

it('S4 répond depuis le PJ, rend public le Privilège et protège la main', () => {
  const s = setup('Saturne', true);
  s.first = 3;
  s.stack[2] = { kind: 'round', queue: [0, 1, 2] };
  s.players[0].followers = 5;
  grant(s, 3, 'P5');
  deal(s, 3, 'M1a');
  deal(s, 1, 'I2a');
  const pending = act(s, ability('S4'));
  expect(legal(pending)).toEqual([give('M1a'), give('P5')]);
  const first = engine.transition(pending, {
    actor: 3,
    revision: pending.revision,
    decision: give('P5'),
  });
  expect(first.events[0].audience).toBe('public');
  expect(first.state.players[0].privileges).toEqual(['P5']);
  expect(() => act(first.state, { kind: 'pass' })).toThrow(IllegalAction);
  const second = engine.transition(JSON.parse(JSON.stringify(first.state)), {
    actor: 1,
    revision: first.state.revision,
    decision: give('I2a'),
  });
  expect(second.events[0].audience).toEqual([1, 0]);
  expect(second.state.players[0].hand).toEqual(['I2a']);
  expect(engine.getLegalActions(second.state)[0].actor).toBe(1);
});

it('S4 B09 exige un coût complet et une victime, une Foule suffit', () => {
  const s = setup('Saturne', true);
  s.players[0].followers = 5;
  expect(legal(s)).not.toContainEqual(ability('S4'));
  s.players[1].crowds = 1;
  s.players[0].followers = 4;
  expect(legal(s)).not.toContainEqual(ability('S4'));
  s.players[0].followers = 5;
  const next = act(s, ability('S4'));
  expect(next.players[1].crowds).toBe(0);
  expect(next.stack.at(-1)?.kind).toBe('round');
});
