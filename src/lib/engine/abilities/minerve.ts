import { selectionDecisions, type Option } from '../actions';
import { currentContest } from '../contest';
import { discardPlan, payCost } from '../costs';
import type { SelectionFrame } from '../frames';
import { deployToken, readyPriests, movePriest, placePriest } from '../pieces';
import { gain, drawCards } from '../resources';
import type { GameState, Place } from '../types';
import { discardPrefix, pieceOptions, prefix, resolveAbility } from './common';

export function minerveOptions(
  state: GameState,
  frame: SelectionFrame,
): Option[] {
  const { actor, id, picked } = frame;
  const { at } = currentContest(state);
  const ready = readyPriests(state, actor);
  if (id === 'N1') {
    const options: Option[] = [];
    for (const value of [1, 2, 3, 4, 5] as const) {
      const paid = payCost(state, actor, { followers: value });
      const next = paid && deployToken(paid, actor, value, at);
      if (next)
        options.push({
          decision: { kind: 'pick', choice: { field: 'amount', value } },
          apply: () => resolveAbility(next, actor, id),
        });
    }
    return options;
  }
  if (id === 'N2') {
    const targets = Object.keys(state.pieces).filter((p) => {
      const { zone, seat } = state.pieces[p];
      return seat === actor && zone.kind === 'board' && zone.at === at;
    });
    function moves(piece: string) {
      const paid = payCost(
        state,
        actor,
        { piece: { kind: 'ritual', threshold: 3, mode: 'exact' } },
        { piece },
      );
      if (!paid) return [];
      return pieceOptions(targets, (target) => {
        const moved = movePriest(paid, actor, target, (at + 1) as Place);
        return (
          moved &&
          resolveAbility(gain(moved, actor, 'coins', 1) ?? moved, actor, id)
        );
      });
    }
    if (picked.length) return moves(String(picked[0].value));
    return ready
      .filter((p) => moves(p).length)
      .map((value) => prefix(state, frame, { field: 'piece', value }));
  }
  if (id === 'N3') {
    if (ready.length < 4 || state.players[actor].coins < 2) return [];
    if (picked.length < 2)
      return discardPrefix(state, frame, discardPlan(state, actor, 2));
    const pieces = picked.slice(2);
    return selectionDecisions(
      {
        field: 'piece',
        ids: ready,
        minimum: 4,
        ordered: false,
        variable: true,
      },
      pieces,
    ).map((decision) => {
      if (decision.kind === 'pick')
        return prefix(state, frame, decision.choice);
      return {
        decision,
        apply: () => {
          let next = payCost(
            state,
            actor,
            { coins: 2, discard: 2 },
            { cards: picked.slice(0, 2).map((c) => String(c.value)) },
          )!;
          for (const p of pieces)
            next = placePriest(next, actor, String(p.value), at)!;
          return resolveAbility(next, actor, id);
        },
      };
    });
  }
  return pieceOptions(ready, (piece) => {
    const paid = payCost(
      state,
      actor,
      { piece: { kind: 'sacrifice', minimum: 3 } },
      { piece },
    );
    if (!paid) return null;
    let next = gain(paid, actor, 'coins', 3) ?? paid;
    next = drawCards(next, actor, 'intrigue', 1) ?? next;
    next = drawCards(next, actor, 'miracle', 1) ?? next;
    const [card, ...privilege] = next.piles.privilege;
    if (card) {
      const players = next.players.slice();
      players[actor] = {
        ...players[actor],
        privileges: [...players[actor].privileges, card],
      };
      next = { ...next, players, piles: { ...next.piles, privilege } };
    }
    return resolveAbility(next, actor, id);
  });
}
