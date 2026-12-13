import { divinePower } from './influence';
import { openTurn } from './supremacy';
import type { GameState, Seat, Transition } from './types';

type Outcome = NonNullable<GameState['outcome']>;

export function reachedWays(state: GameState) {
  const altars = state.players.map(() => 0);
  for (const { seat, zone } of Object.values(state.pieces)) {
    if (zone.kind === 'altar') altars[seat]++;
  }
  return state.players.map((player, index) => {
    const ways: Outcome['ways'] = [];
    if (altars[index] >= 5) ways.push('altars');
    if (player.crowds >= 4) ways.push('crowds');
    if (player.invocations === 2) ways.push('invocations');
    return ways;
  });
}

function outcomeAtEnd(state: GameState) {
  let result: Outcome | null = null;
  // Un célébrant peut gagner. Seules les conditions encore remplies comptent.
  for (const [index, ways] of reachedWays(state).entries()) {
    const winner = index as Seat;
    if (!ways.length) continue;
    if (
      !result ||
      divinePower(state, winner) > divinePower(state, result.winner)
    )
      result = { winner, ways };
  }
  return result;
}

function refreshMarket(state: GameState): GameState {
  if (!state.market.includes(null)) return state;
  const pile = [
    ...state.piles.privilege,
    ...state.market.filter((card) => card !== null),
  ];
  const [a = null, b = null, c = null, ...privilege] = pile;
  return { ...state, market: [a, b, c], piles: { ...state.piles, privilege } };
}

export function endTurn(state: GameState): Transition {
  const outcome = outcomeAtEnd(state);
  if (outcome)
    return {
      state: { ...state, outcome, stack: [] },
      events: [
        {
          code: 'victory',
          values: [outcome.winner, ...outcome.ways],
          audience: 'public',
        },
      ],
    };
  const pieces = { ...state.pieces };
  for (const [id, piece] of Object.entries(pieces)) {
    if (piece.zone.kind === 'ritual')
      pieces[id] = { ...piece, zone: { kind: 'ready' } };
  }
  const next = openTurn({
    ...refreshMarket(state),
    pieces,
    players: state.players.map((player) => ({
      ...player,
      placements: 0,
      prayed: false,
    })),
    first: state.lastWinner ?? state.first,
    lastWinner: null,
    celebrating: null,
    turn: state.turn + 1,
  });
  return {
    state: next,
    events: [
      {
        code: 'turnStarted',
        values: [next.turn, next.first],
        audience: 'public',
      },
    ],
  };
}
