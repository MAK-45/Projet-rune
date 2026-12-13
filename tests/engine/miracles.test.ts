import { expect, it } from 'vitest';
import {
  createDecisionEngine,
  createGame,
  IllegalAction,
  placeRules,
  type Action,
  type Decision,
  type GameState,
} from '../../src/lib/engine';
import { localInfluence } from '../../src/lib/engine/influence';
import { upgrade } from '../../src/lib/engine/pieces';
import { bank, lose } from '../../src/lib/engine/resources';
import { deal, round } from './card-fixtures';
import { checked, config, frozen, grant, place } from './fixtures';
import { pass } from './place-fixtures';

const engine = createDecisionEngine(placeRules());
const play = (card: string): Decision => ({ kind: 'play', card });
const piece = (value: string): Decision => ({
  kind: 'pick',
  choice: { field: 'piece', value },
});
const destination = (value: number): Decision => ({
  kind: 'pick',
  choice: { field: 'place', value },
});
const variant = (value: string): Decision => ({
  kind: 'pick',
  choice: { field: 'variant', value },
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
  s.pieces['0:1:a'].zone = { kind: 'ready' };
  const player = s.players[0];
  switch (card.slice(0, 2)) {
    case 'M1':
      player.placements = 3;
      grant(s, 1, 'P4-01');
      place(s, '1:1:a');
      break;
    case 'M2':
      player.followers = 3;
      place(s, '0:2:a');
      break;
    case 'M3':
      place(s, '0:5:a');
      break;
    case 'M4':
      player.coins = 1;
      place(s, '0:P');
      break;
    case 'M5':
      player.followers = 3;
      place(s, '0:1:a');
      break;
    case 'M6':
      player.followers = 4;
      player.crowds = 3;
      place(s, '0:1:a');
      break;
    case 'M7':
      player.followers = 8;
      player.coins = 0;
      place(s, '0:1:a');
      break;
  }
  return s;
}

const parameters: Record<string, Decision[]> = {
  M1: [piece('0:P')],
  M2: [piece('0:2:a'), destination(9)],
  M3: [piece('0:5:a')],
  M4: [piece('0:P')],
  M5: [piece('0:1:a')],
  M6: [],
  M7: [variant('coins')],
};
for (const [effect, choices] of Object.entries(parameters)) {
  for (const copy of ['a', 'b', 'c', 'd']) {
    const card = effect + copy;
    const high = copy === 'b' || copy === 'd';
    for (const dark of [false, true]) {
      it(card + ' · ' + (dark ? 'Ténèbres' : 'Lumière'), () => {
        const s = setup(card);
        s.players[0].invocations = dark ? 1 : 0;
        if (!dark && (copy === 'c' || copy === 'd')) {
          expect(legal(s)).toEqual([pass]);
          expect(() => act(s, play(card))).toThrow(IllegalAction);
          return;
        }
        const result = act(s, play(card), ...choices);
        const player = result.players[0];
        expect(player.hand).toEqual([]);
        expect(result.piles.miracle).toEqual([...s.piles.miracle, card]);
        expect(result.stack).toEqual([
          ...s.stack.slice(0, -1),
          { kind: 'round', queue: [1] },
        ]);
        expect(result.revision).toBe(1 + choices.length);
        expect(result.outcome).toBeNull();
        switch (effect) {
          case 'M1':
            expect(player).toMatchObject({
              followers: 2,
              coins: 5,
              placements: 3,
            });
            expect(result.players[1].coins).toBe(5);
            expect(result.pieces['0:P'].zone).toEqual({
              kind: 'board',
              at: 6,
              boost: 0,
              stake: 0,
            });
            break;
          case 'M2':
            expect(result.pieces['0:2:a'].zone).toMatchObject({
              at: 9,
              stake: 0,
            });
            break;
          case 'M3':
            expect(localInfluence(result, 0, 6).influence).toBe(high ? 12 : 7);
            break;
          case 'M4':
            expect(result.pieces['0:P'].zone.kind).toBe('ready');
            expect(player.coins).toBe(8);
            break;
          case 'M5':
            expect(player.followers).toBe(0);
            expect(localInfluence(result, 0, 6)).toMatchObject({
              altars: 1,
              priests: 0,
              influence: 4,
            });
            break;
          case 'M6':
            expect(player).toMatchObject({ followers: 0, crowds: 4 });
            break;
          case 'M7': {
            expect(player).toMatchObject({ coins: high ? 7 : 4, followers: 8 });
            expect(
              act(s, play(card), variant('followers')).players[0],
            ).toMatchObject({ coins: 0, followers: 9 });
            const low = structuredClone(s);
            low.players[0].followers = 2;
            expect(
              act(low, play(card), variant('followers')).players[0].followers,
            ).toBe(high ? 4 : 3);
            break;
          }
        }
      });
    }
  }
}

it('M1 et A14 · ni Personnalité, ni cible engagée, ni pose sous le seuil', () => {
  const s = setup('M1a');
  s.players[0].followers = 1;
  expect(legal(s)).toEqual([pass]);
  s.contest!.at = 7;
  grant(s, 0, 'P1-07');
  expect(legal(s)).toEqual([pass]);
  s.players[0].followers = 3;
  s.pieces['0:P'].zone = { kind: 'ritual' };
  place(s, '0:2:a', 7);
  expect(legal(act(s, play('M1a')))).toEqual([piece('0:1:a'), piece('0:3:a')]);
});

it('M2, A14 et L2d · sélection privée, reprise et perte de la mise au départ', () => {
  const s = setup('M2a');
  grant(s, 0, 'P1-10');
  s.pieces['0:2:a'].zone = { kind: 'board', at: 6, stake: 6, boost: 7 };
  const first = engine.transition(frozen(s), {
    actor: 0,
    revision: 0,
    decision: play('M2a'),
  });
  expect(first.events.every((e) => e.audience !== 'public')).toBe(true);
  const picked = act(first.state, piece('0:2:a'));
  expect(picked.players).toEqual(s.players);
  expect(picked.pieces).toEqual(s.pieces);
  expect(picked.piles).toEqual(s.piles);
  expect(legal(picked)).toEqual([
    destination(7),
    destination(8),
    destination(9),
  ]);
  for (const to of [1, 6, 10, 13])
    expect(() => act(picked, destination(to))).toThrow(IllegalAction);
  const resumed = engine.resume(JSON.parse(JSON.stringify(picked)), [
    { actor: 0, revision: 2, decision: destination(9) },
  ]);
  expect(resumed.state.pieces['0:2:a'].zone).toEqual({
    kind: 'board',
    at: 9,
    boost: 0,
    stake: 0,
  });
  expect(bank(resumed.state)).toBe(bank(s) + 6);
  expect(resumed.events.map((e) => e.code)).toEqual(['play', 'miracle']);
  expect(act(resumed.state, pass).contest?.at).toBe(9);
});

it('M2 · aucun préfixe sans destination, y compris à la Faille', () => {
  const s = setup('M2a');
  s.players[0].followers = 2;
  expect(legal(s)).toEqual([pass]);
  s.players[0].followers = 9;
  s.contest!.at = 13;
  place(s, '0:2:a', 13);
  expect(legal(s)).toEqual([pass]);
});

it('M3 et T07 · bonus et mise suivent le support puis disparaissent après nettoyage', () => {
  const s = round();
  deal(s, 0, 'M3b');
  place(s, '0:1:a', 9);
  place(s, '0:P');
  place(s, '0:3:a', 6, 6);
  place(s, '1:1:a');
  const pending = act(s, play('M3b'));
  expect(legal(pending)).toEqual([piece('0:3:a')]);
  const boosted = act(pending, piece('0:3:a'));
  const improved = checked(upgrade(boosted, 0, '0:3:a', 2));
  expect(improved.pieces['0:5:a'].zone).toMatchObject({ boost: 7, stake: 6 });
  const scored = act(improved, pass);
  expect(scored.contest?.result?.influence[0]).toBe(14);
  expect(bank(scored)).toBe(bank(s) + 6);
  const after = act(scored, { kind: 'declineEffect' });
  expect(after.pieces['0:5:a']).toMatchObject({
    value: 5,
    zone: { kind: 'ready' },
  });
});

it('M4, B9 et L2d · banque vide, seule la libération de la mise permet le retrait', () => {
  const s = setup('M4a');
  s.players[1].coins = 93;
  place(s, '0:P', 6, 6);
  place(s, '0:2:a');
  place(s, '1:P');
  expect(bank(s)).toBe(0);
  const pending = act(s, play('M4a'));
  expect(legal(pending)).toEqual([piece('0:P')]);
  const after = act(pending, piece('0:P'));
  expect(after.players[0].coins).toBe(7);
  expect(bank(after)).toBe(0);
  expect(after.pieces['0:P'].zone.kind).toBe('ready');
  const empty = setup('M4a');
  empty.players[1].coins = 99;
  expect(legal(empty)).toEqual([pass]);
});
it('M4, P7 et C05 · prime personnelle, dernier départ et poursuite de la ronde', () => {
  const s = setup('M4a');
  grant(s, 0, 'P7');
  const next = act(s, play('M4a'), piece('0:P'));
  expect(next.players[0].coins).toBe(11);
  expect(next.contest?.at).toBe(6);
  const after = act(next, pass);
  expect(after.turn).toBe(2);
  expect(after.players.map((p) => p.coins)).toEqual([11, 5]);
});
it('M4 · ni Prêtre adverse ni Prêtre à un autre Lieu', () => {
  const s = setup('M4a');
  place(s, '0:P', 8);
  place(s, '1:P');
  expect(legal(s)).toEqual([pass]);
});
it('M5 et L2d · paiement intégral, Autel unique et libération de mise', () => {
  const s = setup('M5a');
  s.players[0].followers = 2;
  expect(legal(s)).toEqual([pass]);
  s.players[0].followers = 3;
  s.pieces['0:2:a'].zone = { kind: 'altar', at: 6 };
  expect(legal(s)).toEqual([pass]);
  s.pieces['0:2:a'].zone = { kind: 'ready' };
  place(s, '0:P');
  place(s, '0:1:a', 7);
  expect(legal(s)).toEqual([pass]);
  place(s, '0:1:a', 6, 6);
  const pending = act(s, play('M5a'));
  expect(pending.players[0].followers).toBe(3);
  expect(() => act(pending, piece('0:P'))).toThrow(IllegalAction);
  const after = act(pending, piece('0:1:a'));
  expect(bank(after)).toBe(bank(s) + 6);
  expect(after.players[0].followers).toBe(0);
});
it('M6 et T10 · sans stock ou sans quatre Fidèles, aucun débit', () => {
  const s = createGame(
    config(['Mercure', 'Mars', 'Uranus', 'Orcus', 'Minerve']),
  );
  const prepared = round();
  s.stack = prepared.stack;
  s.contest = prepared.contest;
  place(s, '0:1:a');
  deal(s, 0, 'M6a');
  s.players.forEach((p, i) => (p.crowds = i === 0 ? 4 : 3));
  s.players[0].followers = 4;
  expect(legal(s)).toEqual([pass]);
  const released = checked(lose(s, 1, 'crowds', 1));
  expect(act(released, play('M6a')).players[0]).toMatchObject({
    followers: 0,
    crowds: 5,
  });
  const poor = setup('M6a');
  poor.players[0].followers = 3;
  expect(() => act(poor, play('M6a'))).toThrow(IllegalAction);
  expect(poor.players[0].followers).toBe(3);
});
it('M7 · suppression des variantes sans gain et plafonnement au stock restant', () => {
  const s = setup('M7b');
  s.players[0].followers = 9;
  s.players[1].coins = 99;
  const pending = act(s, play('M7b'));
  expect(legal(pending)).toEqual([variant('coins')]);
  expect(act(pending, variant('coins')).players[0].coins).toBe(1);
  const empty = structuredClone(s);
  empty.players[1].coins = 100;
  expect(legal(empty)).toEqual([pass]);
  empty.players[0].followers = 8;
  expect(legal(act(empty, play('M7b')))).toEqual([variant('followers')]);
});

it('Rejeu depuis la distribution · piocher M1 aux Ruines puis gagner le Marché avec le Patriarche', () => {
  const initial = { ...config(), seed: 57 };
  const actions: Action[] = [];
  let state = createGame(initial);
  expect(state.piles.miracle[0]).toBe('M1a');
  const decisions: Decision[] = [
    { kind: 'preach', piece: '0:1:a', at: 1 },
    { kind: 'preach', piece: '1:1:a', at: 6 },
    { kind: 'pray' },
    { kind: 'endTrade' },
    { kind: 'pray' },
    { kind: 'endTrade' },
    pass,
    pass,
    { kind: 'takeEffect', at: 1 },
    play('M1a'),
    piece('0:P'),
    pass,
    { kind: 'takeEffect', at: 6 },
  ];
  for (const decision of decisions) {
    const action = {
      actor: engine.getLegalActions(state)[0].actor,
      revision: state.revision,
      decision,
    };
    actions.push(action);
    state = engine.applyAction(frozen(state), action);
  }
  expect(state.turn).toBe(2);
  expect(state.players.map((p) => p.coins)).toEqual([11, 7]);
  expect(state.players[0].hand).toEqual([]);
  expect(state.piles.miracle.at(-1)).toBe('M1a');
  expect(state.pieces['0:P'].zone.kind).toBe('ready');
  expect(engine.replay({ config: initial, actions }).state).toEqual(state);
});
