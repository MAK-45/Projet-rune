import { discardableCards } from '../cards';
import { clockwiseSeats } from '../contest';
import { discardPlan, payCost } from '../costs';
import { selectionOptions, type SelectionFrame } from '../frames';
import { buildAltar, readyPriests, sacrifice, upgrade } from '../pieces';
import { gain, lose } from '../resources';
import type { GameState, Seat } from '../types';
import { localTokens, pieceOptions, resolveAbility, select } from './common';

export function ancientWill(state: GameState, actor: Seat) {
  let next = payCost(state, actor, { followers: 5 });
  if (!next) return null;
  const paid = next;
  const queue: Seat[] = [];
  for (const seat of clockwiseSeats(state)) {
    if (seat === actor || state.players[seat].invocations) continue;
    next = lose(next, seat, 'crowds', 1);
    if (discardableCards(next, seat).length) queue.push(seat);
  }
  if (queue.length)
    next = {
      ...next,
      stack: [
        ...next.stack,
        { kind: 'give', queue, to: actor, handOnly: false },
      ],
    };
  return next === paid ? null : resolveAbility(next, actor, 'S4');
}

function abyssTargets(state: GameState, actor: Seat, piece: string) {
  const value = state.pieces[piece]?.value;
  const paid = payCost(
    state,
    actor,
    { piece: { kind: 'sacrifice' } },
    { piece },
  );
  if (!paid || typeof value !== 'number') return [];
  return pieceOptions(localTokens(paid, actor), (target) => {
    const next = upgrade(paid, actor, target, value);
    return next && resolveAbility(next, actor, 'S1');
  });
}

export function saturneOptions(state: GameState, frame: SelectionFrame) {
  const { actor, id, picked } = frame;
  if (id === 'S1') {
    if (picked.length)
      return abyssTargets(state, actor, String(picked[0].value));
    return pieceOptions(readyPriests(state, actor), (piece) =>
      abyssTargets(state, actor, piece).length
        ? select(state, {
            ...frame,
            picked: [{ field: 'piece', value: piece }],
          })
        : null,
    );
  }
  if (id === 'S2') {
    let paid = payCost(state, actor, { followers: 5 });
    if (!paid) return [];
    for (const piece of readyPriests(paid, actor))
      paid = sacrifice(paid, actor, piece) ?? paid;
    const after = paid;
    return pieceOptions(localTokens(after, actor), (target) => {
      const next = buildAltar(after, actor, target);
      return next && resolveAbility(next, actor, id);
    });
  }
  return selectionOptions(
    frame,
    discardPlan(state, actor, 2),
    (current, choices) => {
      const cards = choices.map((c) => String(c.value));
      const paid = payCost(current, actor, { discard: 2 }, { cards });
      if (!paid) throw new Error('Défausse impossible');
      let next = gain(paid, actor, 'followers', 2) ?? paid;
      for (const seat of clockwiseSeats(paid))
        if (next.players[seat].coins >= 7) next = lose(next, seat, 'coins', 7);
      return resolveAbility(next, actor, id);
    },
  );
}
