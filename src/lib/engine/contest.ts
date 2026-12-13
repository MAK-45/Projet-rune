import { getCatalog } from './catalog';
import { divinePower, localInfluence } from './influence';
import { distributeCoins } from './resources';
import type { Contest, GameState, Place, Seat } from './types';

export function activeSeats(state: GameState) {
  return state.players
    .map((_, i) => ((state.first + i) % state.players.length) as Seat)
    .filter((s) => s !== state.celebrating);
}

export function nextPlace(state: GameState, start: number) {
  let next: Place | null = null;
  for (const { seat, zone } of Object.values(state.pieces)) {
    if (seat === state.celebrating || !('at' in zone) || zone.at < start)
      continue;
    if (next === null || zone.at < next) next = zone.at;
  }
  return next;
}

export function currentContest(state: GameState) {
  if (!state.contest) throw new Error('Aucun Lieu actif');
  return state.contest;
}

export function scoreContest(state: GameState): GameState {
  const contest = currentContest(state);
  const { at, control, invert } = contest;
  const totals = state.players.map((_, i) =>
    localInfluence(state, i as Seat, at),
  );
  const eligible = activeSeats(state).filter((s) => totals[s].present);
  const influence = totals.map((t) => t.influence);
  const pieces = { ...state.pieces };
  let carrier: Seat | null = null;
  for (const [id, piece] of Object.entries(pieces)) {
    const { zone, seat } = piece;
    if (zone.kind !== 'board' || zone.at !== at || !zone.stake) continue;
    if (eligible.includes(seat)) carrier = seat;
    pieces[id] = { ...piece, zone: { ...zone, stake: 0 } };
  }
  let best: Seat | null = null;
  for (const seat of eligible) {
    if (best === null) {
      best = seat;
      continue;
    }
    const difference =
      influence[seat] - influence[best] ||
      divinePower(state, seat) - divinePower(state, best);
    if (invert ? difference < 0 : difference > 0) best = seat;
  }
  const winner = control ?? carrier ?? best;
  const result = { eligible, influence, winner, usedCommunity: [] };
  return {
    ...state,
    pieces,
    lastWinner: winner ?? state.lastWinner,
    contest: { ...contest, result },
  };
}

export function resultOf(contest: Contest) {
  if (!contest.result) throw new Error('Décompte manquant');
  return contest.result;
}

export function meetsInvocationThreshold(state: GameState, actor: Seat) {
  const contest = state.contest;
  return (
    contest?.at === 13 &&
    contest.result !== null &&
    contest.result.influence[actor] >= divinePower(state, actor)
  );
}

export function communitySeats(state: GameState) {
  const contest = currentContest(state);
  const { winner, eligible, influence } = resultOf(contest);
  const { privileges } = getCatalog(state.config.catalog);
  return eligible.filter(
    (seat) =>
      seat !== winner &&
      influence[seat] >= 1 &&
      privileges.some(
        (c) =>
          c.effect === 'P3' &&
          c.place === contest.at &&
          state.players[seat].privileges.includes(c.id),
      ),
  );
}

export function cleanupContest(state: GameState): GameState {
  const contest = currentContest(state);
  const { eligible, winner, usedCommunity } = resultOf(contest);
  const recipients = eligible.filter(
    (seat) => seat !== winner && !usedCommunity.includes(seat),
  );
  const { alms } = getCatalog(state.config.catalog).places[contest.at];
  const paid = contest.blocked
    ? state
    : distributeCoins(state, recipients, alms);
  const pieces = { ...paid.pieces };
  for (const [id, piece] of Object.entries(pieces)) {
    if (piece.zone.kind === 'board' && piece.zone.at === contest.at)
      pieces[id] = { ...piece, zone: { kind: 'ready' } };
  }
  return { ...paid, pieces, contest: null };
}
