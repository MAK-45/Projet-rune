import { revealIntrigue, secretCard } from '../cards';
import { clockwiseSeats, currentContest } from '../contest';
import { discardPlan, payCost } from '../costs';
import { selectionOptions, type SelectionFrame } from '../frames';
import { movePriest, upgrade } from '../pieces';
import { drawCards, gain, lose } from '../resources';
import type { GameState, Place, Seat } from '../types';
import { localTokens, pieceOptions, resolveAbility } from './common';

export function mercureEffect(state: GameState, actor: Seat, id: string) {
  if (id === 'E4') {
    const paid = payCost(state, actor, { coins: 15 });
    const next = paid && gain(paid, actor, 'crowds', 1);
    return (
      next &&
      resolveAbility(drawCards(next, actor, 'miracle', 2) ?? next, actor, id)
    );
  }
  let next = payCost(state, actor, { followers: 2 });
  if (!next) return null;
  let total = 0;
  for (const seat of clockwiseSeats(state)) {
    const p = state.players[seat];
    if (seat === actor || p.invocations) continue;
    total += Math.min(p.coins, 7);
    next = lose(next, seat, 'coins', 7);
  }
  const raid = total && gain(next, actor, 'coins', total);
  return raid ? resolveAbility(raid, actor, id) : null;
}
export function mercureOptions(state: GameState, frame: SelectionFrame) {
  const { actor, id } = frame;
  if (id === 'E1') {
    const paid = payCost(state, actor, { coins: 6 });
    if (!paid) return [];
    return pieceOptions(localTokens(state, actor), (piece) => {
      const moved = movePriest(
        paid,
        actor,
        piece,
        (currentContest(state).at + 1) as Place,
      );
      const next = moved && upgrade(moved, actor, piece, 1);
      return next && resolveAbility(next, actor, id);
    });
  }
  if (state.players[actor].coins < 2) return [];
  const plan = discardPlan(state, actor, 1);
  if (!state.piles.intrigue.length)
    plan.ids = plan.ids.filter(
      (c) => secretCard(state, c)?.family === 'intrigue',
    );
  return selectionOptions(frame, plan, (s, [choice]) => {
    const paid = payCost(
      s,
      actor,
      { coins: 2, discard: 1 },
      { cards: [String(choice.value)] },
    )!;
    const card = secretCard(paid, paid.piles.intrigue[0]);
    if (card?.family !== 'intrigue') throw new Error('Intrigue attendue');
    const revealed = revealIntrigue(paid, actor)!;
    const result = resolveAbility(
      gain(revealed.state, actor, 'coins', card.sale) ?? revealed.state,
      actor,
      id,
    );
    return { ...result, events: [...result.events, ...revealed.events] };
  });
}
