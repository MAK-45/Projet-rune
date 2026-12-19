import { ownedPrivileges } from './privileges';
import type { Option } from './actions';
import { getCatalog } from './catalog';
import { advanceQueue, replaceTop } from './frames';
import { placePriest, readyPriests } from './pieces';
import { tradeOptions } from './trade';
import type { Rules } from './transition';
import type { EventRecord, GameState, Place, Seat, Player } from './types';

// Les effets de Lieu fournissent un exécuteur seulement si une réalisation existe.
export type PrayerEffect = (
  state: GameState,
  actor: Seat,
  at: Place,
) => Option['apply'] | null;

export function isPatriarchLying(state: GameState, seat: Seat) {
  return (
    state.players[seat].prayed &&
    state.stack.some((f) => f.kind === 'intention')
  );
}

function locations(state: GameState) {
  return Object.keys(getCatalog(state.config.catalog).places).map(
    Number,
  ) as Place[];
}

function prayerOptions(state: GameState, actor: Seat, effect: PrayerEffect) {
  const { places } = getCatalog(state.config.catalog);
  const options: Option[] = [];
  for (const at of locations(state)) {
    const minimum = places[at].minCrowds;
    if (minimum === null || state.players[actor].crowds < minimum) continue;
    const apply = effect(state, actor, at);
    if (apply)
      options.push({
        decision: { kind: 'prayerEffect', at },
        apply: () => apply(state),
      });
  }
  return options;
}

// B2 : ordre horaire depuis le PJ, puis identifiant de carte.
function collectTithes(
  state: GameState,
  players: Player[],
  actor: Seat,
  at: Place,
  events: EventRecord[],
) {
  const { privileges } = getCatalog(state.config.catalog);
  const payer = players[actor];
  for (let i = 0; i < players.length && payer.coins; i++) {
    const seat = (state.first + i) % players.length;
    if (seat === actor) continue;
    for (const id of [...players[seat].privileges].sort()) {
      const card = privileges.find((c) => c.id === id);
      if (card?.effect !== 'P4' || !card.places.includes(at)) continue;
      players[seat] = {
        ...players[seat],
        coins: players[seat].coins + 1,
      };
      payer.coins--;
      events.push({
        code: 'tithe',
        values: [actor, seat, id],
        audience: 'public',
      });
      if (!payer.coins) break;
    }
  }
}

export function placementTerms(state: GameState, actor: Seat) {
  const { places, placement } = getCatalog(state.config.catalog);
  const player = state.players[actor];
  const rank = player.placements + 1;
  const owned = ownedPrivileges(state, actor);
  const free =
    rank <= placement.freeCount ||
    owned.some((c) => c.effect === 'P2' && c.rank === rank);
  const cost = free ? 0 : placement.followerCost;
  const minimum = (at: Place) =>
    owned.some((c) => c.effect === 'P1' && c.place === at)
      ? 0
      : places[at].minFollowers;
  return { rank, cost, minimum };
}

function preachOptions(state: GameState, actor: Seat): Option[] {
  const player = state.players[actor];
  const { rank, cost, minimum } = placementTerms(state, actor);
  if (player.followers < cost) return [];
  const options: Option[] = [];
  const priests = readyPriests(state, actor);
  for (const at of locations(state)) {
    // A03 : le seuil porte sur les Fidèles présents avant la pose.
    if (player.followers < minimum(at)) continue;
    for (const piece of priests) {
      options.push({
        decision: { kind: 'preach', piece, at },
        apply(state) {
          const placed = placePriest(state, actor, piece, at);
          if (!placed) throw new Error('Prêtre indisponible');
          const players = placed.players.slice();
          players[actor] = {
            ...player,
            placements: rank,
            followers: player.followers - cost,
          };
          const events: EventRecord[] = [
            {
              code: 'preach',
              values: [actor, piece, at, rank],
              audience: 'public',
            },
          ];
          collectTithes(state, players, actor, at, events);
          return {
            state: advanceQueue({ ...placed, players }, true),
            events,
          };
        },
      });
    }
  }
  return options;
}

export function intentionRules(effect: PrayerEffect, next: Rules): Rules {
  return {
    options(state, frame, actor) {
      switch (frame.kind) {
        case 'intention':
          return [
            ...preachOptions(state, actor),
            {
              decision: { kind: 'pray' },
              apply(state) {
                const players = state.players.slice();
                players[actor] = { ...players[actor], prayed: true };
                const trade = advanceQueue({ ...state, players });
                trade.stack.push({ kind: 'trade', queue: [actor] });
                if (prayerOptions(trade, actor, effect).length)
                  trade.stack.push({ kind: 'prayer', queue: [actor] });
                return {
                  state: trade,
                  events: [
                    { code: 'pray', values: [actor], audience: 'public' },
                  ],
                };
              },
            },
          ];
        case 'prayer': {
          const trade = replaceTop(state);
          return [
            ...prayerOptions(trade, actor, effect),
            {
              decision: { kind: 'skipPrayer' },
              apply: () => ({
                state: trade,
                events: [
                  { code: 'skipPrayer', values: [actor], audience: 'public' },
                ],
              }),
            },
          ];
        }
        case 'trade':
          return tradeOptions(state, actor);
        default:
          return next.options(state, frame, actor);
      }
    },
    advance(state, frame) {
      if (frame.kind === 'intention')
        return {
          state: replaceTop(state, { kind: 'scan', next: 1 }),
          events: [],
        };
      return next.advance(state, frame);
    },
  };
}
