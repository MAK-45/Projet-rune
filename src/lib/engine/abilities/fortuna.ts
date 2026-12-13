import type { Option } from '../actions';
import { getCatalog } from '../catalog';
import { currentContest } from '../contest';
import { payCost, discardPlan } from '../costs';
import { type SelectionFrame } from '../frames';
import { readyPriests, deployToken } from '../pieces';
import { takePrivilege } from '../privileges';
import { gain, drawCards } from '../resources';
import type { GameState, Seat } from '../types';
import { pieceOptions, resolveAbility, discardPrefix } from './common';
import { schedule } from './nested';

export function loyalty(state: GameState, actor: Seat) {
  const paid = payCost(state, actor, { followers: 2 });
  const next = paid && drawCards(paid, actor, 'miracle', 3, 'bottom');
  return next && resolveAbility(next, actor, 'F1');
}
export function fortunaOptions(
  state: GameState,
  frame: SelectionFrame,
): Option[] {
  const { actor, id, picked } = frame;
  if (id === 'F2') {
    const catalog = getCatalog(state.config.catalog);
    const slots = ([0, 1, 2] as const).filter((slot) =>
      catalog.privileges.some(
        (c) =>
          c.id === state.market[slot] && c.price <= state.players[actor].coins,
      ),
    );
    if (!slots.length) return [];
    if (picked.length < 2)
      return discardPrefix(state, frame, discardPlan(state, actor, 2));
    const paid = payCost(
      state,
      actor,
      { discard: 2 },
      { cards: picked.map((c) => String(c.value)) },
    );
    return paid
      ? slots.map((slot) => ({
          decision: { kind: 'pick', choice: { field: 'slot', value: slot } },
          apply: () =>
            resolveAbility(takePrivilege(paid, actor, slot), actor, id),
        }))
      : [];
  }
  return pieceOptions(readyPriests(state, actor), (piece) => {
    if (id === 'F3') {
      if (!state.piles.intrigue.length) return null;
      const paid = payCost(
        state,
        actor,
        { piece: { kind: 'sacrifice', maximum: 4 } },
        { piece },
      );
      return paid && resolveAbility(schedule(paid, actor, id, 3), actor, id);
    }
    const paid = payCost(
      state,
      actor,
      { piece: { kind: 'ritual', threshold: 16, patriarchOnly: true } },
      { piece },
    );
    const placed =
      paid && deployToken(paid, actor, 5, currentContest(state).at);
    const next = placed && gain(placed, actor, 'crowds', 1);
    return next && resolveAbility(next, actor, id);
  });
}
