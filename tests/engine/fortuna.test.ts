import { expect, it } from 'vitest';
import {
  setup,
  verify,
  pick,
  ability,
  legal,
  act,
  engine,
} from './ability-fixtures';
import { deal } from './card-fixtures';
import { grant } from './fixtures';
it('F1 B09 pioche du dessous jusqu’à épuisement', () => {
  const s = setup('Fortuna');
  deal(s, 1, ...s.piles.miracle.slice(1));
  expect(verify(s, 'F1').players[0].hand).toEqual(s.piles.miracle);
});
it('F2 vérifie le prix sans le facturer', () => {
  const s = setup('Fortuna');
  s.players[0].coins = 11;
  deal(s, 0, 'M1a', 'M1b');
  grant(s, 1, 'P5');
  grant(s, 1, 'P6');
  s.piles.privilege.push(...s.market.filter((x) => x !== null));
  s.market = ['P5', 'P6', null];
  s.players[1].privileges = [];
  const p = act(s, ability('F2'), pick('M1a', 'card'), pick('M1b', 'card'));
  expect(legal(p)).toEqual([
    { kind: 'pick', choice: { field: 'slot', value: 0 } },
  ]);
  const n = act(p, legal(p)[0]);
  expect(n.players[0]).toMatchObject({ coins: 11, privileges: ['P5'] });
  expect(n.market[0]).toBeNull();
});
it('F3 INT02 révèle exactement trois fois la même carte', () => {
  const s = setup('Fortuna', true);
  deal(s, 1, ...s.piles.intrigue.filter((c) => c !== 'I4a'));
  const p = act(s, ability('F3'));
  const r = engine.transition(p, {
    actor: 0,
    revision: 1,
    decision: pick('0:3:a'),
  });
  expect(r.events.filter((e) => e.code === 'play')).toHaveLength(3);
  expect(r.state.piles.intrigue).toEqual(['I4a']);
});
it.each(['I6a', 'I3a'])(
  'F3 INT05 reprend après %s et applique deux passifs',
  (card) => {
    const s = setup('Fortuna', true);
    grant(s, 0, 'P5');
    deal(s, 1, 'M1a');
    for (const at of [7, 8] as const)
      s.pieces['1:' + (at - 6) + ':a'].zone = { kind: 'altar', at };
    const ids = ['I9a', card, 'I4a'];
    s.piles.intrigue = [
      ...ids,
      ...s.piles.intrigue.filter((c) => !ids.includes(c)),
    ];
    const p = act(s, ability('F3'), pick('0:3:a'));
    const n = act(JSON.parse(JSON.stringify(p)), legal(p)[0]);
    expect(n.piles.intrigue.slice(-3)).toEqual(ids);
    expect(n.players[0].followers).toBe(4);
    expect(n.stack.at(-1)?.kind).toBe('round');
  },
);
it('F4 exige seize et déploie un 5', () => {
  const s = setup('Fortuna', true);
  s.supremacy = { owner: 0, sinceTurn: 1, spent: false };
  s.players[0].followers = 8;
  expect(legal(s)).not.toContainEqual(ability('F4'));
  s.players[0].followers = 9;
  const n = verify(s, 'F4', pick('0:P'));
  expect(n.players[0].crowds).toBe(1);
  expect(n.pieces['0:5:a'].zone.kind).toBe('board');
});
it.each(['F1', 'F3'])('B09 %s exige une pile non vide', (id) => {
  const s = setup('Fortuna', id === 'F3');
  expect(legal(s)).toContainEqual(ability(id));
  deal(s, 1, ...s.piles[id === 'F3' ? 'intrigue' : 'miracle']);
  expect(legal(s)).not.toContainEqual(ability(id));
});
