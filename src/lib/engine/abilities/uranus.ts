import { currentContest } from '../contest';
import { discardPlan, payCost } from '../costs';
import { selectionOptions, type SelectionFrame } from '../frames';
import { destroyAltar, readyPriests } from '../pieces';
import { drawCards, gain } from '../resources';
import type { GameState, Seat } from '../types';
import { pieceOptions, resolveAbility } from './common';

export function virtues(state: GameState, actor: Seat) {
  const paid = payCost(state, actor, { coins: 7 });
  const count = Object.values(state.pieces).filter(
    ({ zone }) => zone.kind === 'board' && zone.at === currentContest(state).at,
  ).length;
  const drawn = paid && drawCards(paid, actor, 'miracle', count);
  return drawn && resolveAbility(drawn, actor, 'U2');
}
export function uranusOptions(state: GameState, frame: SelectionFrame) {
  const { actor, id } = frame;
  if (id === 'U3')
    return pieceOptions(readyPriests(state, actor), (piece) => {
      const paid = payCost(
        state,
        actor,
        { piece: { kind: 'sacrifice' } },
        { piece },
      );
      const next =
        paid &&
        drawCards(paid, actor, 'intrigue', Number(state.pieces[piece].value));
      return next && resolveAbility(next, actor, id);
    });
  const discard = id === 'U1' ? 2 : 9;
  if (id === 'U4' && !gain(state, actor, 'crowds', 2)) return [];
  return selectionOptions(
    frame,
    discardPlan(state, actor, discard),
    (s, choices) => {
      const paid = payCost(
        s,
        actor,
        { discard },
        { cards: choices.map((c) => String(c.value)) },
      )!;
      const contest = currentContest(paid);
      if (id === 'U1')
        return resolveAbility(
          {
            ...(gain(paid, actor, 'followers', 1) ?? paid),
            contest: { ...contest, invert: true },
          },
          actor,
          id,
        );
      let next = gain(paid, actor, 'crowds', 2)!;
      for (const [piece, { zone }] of Object.entries(paid.pieces))
        if (zone.kind === 'altar' && zone.at === contest.at)
          next = destroyAltar(next, piece)!;
      return resolveAbility(next, actor, id);
    },
  );
}
