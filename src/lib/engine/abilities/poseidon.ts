import { discardableCards } from '../cards';
import { clockwiseSeats, currentContest } from '../contest';
import { discardPlan, payCost } from '../costs';
import type { SelectionFrame } from '../frames';
import { readyPriests, buildAltar } from '../pieces';
import { gain } from '../resources';
import type { GameState } from '../types';
import {
  discardPrefix,
  localTokens,
  pieceOptions,
  resolveAbility,
} from './common';
import { nestedCards } from './nested';

export function poseidonOptions(state: GameState, frame: SelectionFrame) {
  const { actor, id, picked } = frame;
  const { at } = currentContest(state);
  if (id === 'PSE2') {
    const paid = payCost(state, actor, { followers: 2 });
    return paid ? nestedCards(state, paid, frame, picked) : [];
  }
  if (id === 'PSE4') {
    const tokens = localTokens(state, actor);
    if (
      !tokens.length ||
      Object.values(state.pieces).some(
        ({ zone }) => zone.kind === 'altar' && zone.at === at,
      )
    )
      return [];
    if (picked.length < 3)
      return discardPrefix(state, frame, discardPlan(state, actor, 3));
    const paid = payCost(
      state,
      actor,
      { discard: 3 },
      { cards: picked.map((c) => String(c.value)) },
    );
    if (!paid) return [];
    return pieceOptions(tokens, (piece) => {
      const next = buildAltar(paid, actor, piece);
      return next && resolveAbility(next, actor, id);
    });
  }
  const science = id === 'PSE1';
  if (
    science &&
    Object.values(state.pieces).some(
      ({ seat, zone }) =>
        seat !== actor && zone.kind === 'board' && zone.at === at,
    )
  )
    return [];
  return pieceOptions(readyPriests(state, actor), (piece) => {
    const paid = payCost(
      state,
      actor,
      {
        piece: {
          kind: 'ritual',
          threshold: science ? 4 : 15,
          patriarchOnly: !science,
        },
      },
      { piece },
    );
    if (!paid) return null;
    if (science) {
      const next = gain(paid, actor, 'followers', 1);
      return next && resolveAbility(next, actor, id);
    }
    const queue = clockwiseSeats(paid).filter(
      (s) =>
        s !== actor &&
        !paid.players[s].invocations &&
        discardableCards(paid, s).length,
    );
    if (!queue.length) return null;
    return resolveAbility(
      {
        ...paid,
        stack: [
          ...paid.stack,
          { kind: 'give', queue, to: actor, handOnly: false },
        ],
      },
      actor,
      id,
    );
  });
}
