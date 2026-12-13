import { getCatalog } from './catalog';
import { gain } from './resources';
import type { CardId, GameState, Seat, Family, Transition } from './types';

export function ownedPrivileges(state: GameState, seat: Seat) {
  const catalog = getCatalog(state.config.catalog);
  return state.players[seat].privileges.map((id) => {
    const card = catalog.privileges.find((c) => c.id === id);
    if (!card) throw new Error('Privilège inconnu');
    return card;
  });
}

export function patriarchBonus(state: GameState, seat: Seat) {
  const crown =
    state.supremacy?.owner === seat
      ? getCatalog(state.config.catalog).supremacy.bonus
      : 0;
  return ownedPrivileges(state, seat).reduce((sum, c) => sum + c.bonus, crown);
}

export function altarStrength(state: GameState, seat: Seat) {
  return ownedPrivileges(state, seat).some((c) => c.effect === 'P6') ? 5 : 4;
}

export function transferPrivilege(
  state: GameState,
  from: Seat,
  to: Seat,
  id: CardId,
): GameState | null {
  const source = state.players[from];
  if (from === to || !source.privileges.includes(id)) return null;
  const players = state.players.slice();
  players[from] = {
    ...source,
    privileges: source.privileges.filter((card) => card !== id),
  };
  const target = players[to];
  players[to] = { ...target, privileges: [...target.privileges, id] };
  return { ...state, players };
}

// B10 : lire la propriété après la résolution, y compris en cas de transfert.
export function afterPlay(
  state: GameState,
  actor: Seat,
  family: Exclude<Family, 'privilege'>,
): Transition {
  const intrigue = family === 'intrigue';
  const effect = intrigue ? 'P5' : 'P7';
  const resource = intrigue ? 'followers' : 'coins';
  if (!ownedPrivileges(state, actor).some((c) => c.effect === effect))
    return { state, events: [] };
  const next = gain(state, actor, resource, intrigue ? 1 : 3);
  if (!next) return { state, events: [] };
  const amount = next.players[actor][resource] - state.players[actor][resource];
  return {
    state: next,
    events: [
      { code: 'passive', values: [actor, effect, amount], audience: 'public' },
    ],
  };
}

export function takePrivilege(
  state: GameState,
  actor: Seat,
  slot: 0 | 1 | 2,
): GameState {
  const market: GameState['market'] = [...state.market];
  const card = market[slot];
  if (!card) throw new Error('Emplacement vide');
  market[slot] = null;
  const players = state.players.slice();
  const player = players[actor];
  players[actor] = { ...player, privileges: [...player.privileges, card] };
  return { ...state, players, market };
}
