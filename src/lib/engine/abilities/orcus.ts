import { clockwiseSeats, currentContest } from '../contest';
import { payCost } from '../costs';
import { gainToken, readyPriests, returnPriest, upgrade } from '../pieces';
import { drawCards, gain, lose } from '../resources';
import type { GameState, Rank, Seat } from '../types';
import { localTokens, pieceOptions, resolveAbility } from './common';

export function resurrection(state: GameState, actor: Seat) {
  const paid = payCost(state, actor, { followers: 2 });
  if (!paid) return null;
  const count = readyPriests(paid, actor).length;
  // A15 conserve le paiement même sans jeton de la valeur demandée.
  const next =
    count >= 1 && count <= 5 ? gainToken(paid, actor, count as Rank) : null;
  return resolveAbility(next ?? paid, actor, 'O4');
}

export function orcusOptions(state: GameState, actor: Seat, id: string) {
  if (id === 'O2') {
    const paid = payCost(state, actor, { followers: 1 });
    if (!paid) return [];
    return pieceOptions(localTokens(paid, actor), (piece) => {
      // Rentrer avant l'échange physique pour garder l'identifiant de la cible.
      const returned = returnPriest(paid, piece);
      const next = returned && upgrade(returned, actor, piece, 2);
      return (
        next && resolveAbility(gain(next, actor, 'coins', 2) ?? next, actor, id)
      );
    });
  }
  const { at } = currentContest(state);
  const count = Object.values(state.pieces).filter(
    ({ zone }) => zone.kind === 'board' && zone.at === at,
  ).length;
  return pieceOptions(readyPriests(state, actor), (piece) => {
    const paid = payCost(
      state,
      actor,
      {
        piece: {
          kind: 'sacrifice',
          minimum: id === 'O1' ? 2 : 1,
          maximum: id === 'O3' ? 1 : 5,
        },
      },
      { piece },
    );
    if (!paid) return null;
    if (id === 'O1') {
      const next = gain(paid, actor, 'followers', count);
      return next && resolveAbility(next, actor, id);
    }
    let next = paid;
    for (const seat of clockwiseSeats(paid))
      if (!paid.players[seat].invocations) next = lose(next, seat, 'crowds', 1);
    const drawn = drawCards(next, actor, 'miracle', 1);
    return drawn || next !== paid
      ? resolveAbility(drawn ?? next, actor, id)
      : null;
  });
}
