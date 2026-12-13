import type { Selection } from './actions';
import { discardableCards, discardCards } from './cards';
import { ritual, sacrifice } from './pieces';
import { pay } from './resources';
import type { CardId, GameState, PieceId, Seat } from './types';

export type Cost = {
  coins?: number;
  followers?: number;
  discard?: number;
  piece?:
    | {
        kind: 'ritual';
        threshold: number;
        mode?: 'minimum' | 'exact';
        patriarchOnly?: boolean;
      }
    | { kind: 'sacrifice'; minimum?: number; maximum?: number };
};
type Payment = { cards?: readonly CardId[]; piece?: PieceId };

// Le plan réserve au moins une carte jouable pour un éventuel jeu imbriqué.
export function discardPlan(
  state: GameState,
  actor: Seat,
  count: number,
  reserve?: readonly CardId[],
): Selection {
  const ids = discardableCards(state, actor);
  return {
    field: 'card',
    ids,
    minimum: count,
    ordered: true,
    reserve: reserve?.filter((id) => state.players[actor].hand.includes(id)),
  };
}

// L'appelant peut vérifier les cibles sur la projection sans engager le coût.
export function payCost(
  state: GameState,
  actor: Seat,
  cost: Cost,
  payment: Payment = {},
): GameState | null {
  const { cards = [], piece } = payment;
  if (
    cards.length !== (cost.discard ?? 0) ||
    Boolean(cost.piece) !== (piece !== undefined)
  )
    return null;
  let next = state;
  for (const resource of ['coins', 'followers'] as const) {
    const amount = cost[resource];
    if (amount === undefined) continue;
    const paid = pay(next, actor, resource, amount);
    if (!paid) return null;
    next = paid;
  }
  if (cards.length) {
    const discarded = discardCards(next, actor, cards);
    if (!discarded) return null;
    next = discarded;
  }
  const requirement = cost.piece;
  if (!requirement) return next;
  if (!piece) return null;
  const value = next.pieces[piece]?.value;
  if (requirement.kind === 'ritual') {
    if (requirement.patriarchOnly && value !== 'patriarch') return null;
    return ritual(next, actor, piece, requirement.threshold, requirement.mode);
  }
  if (
    typeof value !== 'number' ||
    value < (requirement.minimum ?? 1) ||
    value > (requirement.maximum ?? 5)
  )
    return null;
  return sacrifice(next, actor, piece);
}
