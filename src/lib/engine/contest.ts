import { ownedPrivileges } from './privileges';
import { getCatalog } from './catalog';
import { divinePower, localInfluence } from './influence';
import { distributeCoins } from './resources';
import type { Contest, GameState, Place, Seat } from './types';

export function clockwiseSeats(state: GameState) {
  return state.players.map(
    (_, i) => ((state.first + i) % state.players.length) as Seat,
  );
}
export function activeSeats(state: GameState) {
  return clockwiseSeats(state).filter((s) => s !== state.celebrating);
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
  return adjudicate(state).scored;
}

export function adjudicate(state: GameState) {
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
  const scored: GameState = {
    ...state,
    pieces,
    lastWinner: winner ?? state.lastWinner,
    contest: { ...contest, result },
  };
  const priority =
    control !== null
      ? 'control'
      : carrier !== null
        ? 'stake'
        : invert
          ? 'inverted'
          : 'influence';
  return { scored, priority } as const;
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
  return eligible.filter(
    (seat) =>
      seat !== winner &&
      influence[seat] >= 1 &&
      ownedPrivileges(state, seat).some(
        (c) => c.effect === 'P3' && c.place === contest.at,
      ),
  );
}

// Une sortie efface les mises et les bonus locaux, sans toucher aux Autels.
function releasePriests(state: GameState, at: Place) {
  const pieces = { ...state.pieces };
  for (const [id, piece] of Object.entries(pieces)) {
    if (piece.zone.kind === 'board' && piece.zone.at === at)
      pieces[id] = { ...piece, zone: { kind: 'ready' } };
  }
  return pieces;
}

export function takeControl(state: GameState, actor: Seat): GameState {
  const contest = currentContest(state);
  return {
    ...state,
    pieces: releasePriests(state, contest.at),
    contest: { ...contest, control: actor },
  };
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
  return { ...paid, pieces: releasePriests(paid, contest.at), contest: null };
}
