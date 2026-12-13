import { altarStrength, patriarchBonus } from './privileges';
import { getCatalog } from './catalog';
import type { GameState, Seat, Place } from './types';

export function divinePower(state: GameState, seat: Seat) {
  const player = state.players[seat];
  const power = getCatalog(state.config.catalog).power[player.rune];
  return player.invocations > 0 ? power.dark : power.light;
}

export function patriarchStrength(state: GameState, seat: Seat) {
  return state.players[seat].followers + patriarchBonus(state, seat);
}

// Un Patriarche de force nulle suffit à établir une présence.
export function localInfluence(state: GameState, seat: Seat, at: Place) {
  let influence = 0;
  let priests = 0;
  let altars = 0;
  for (const piece of Object.values(state.pieces)) {
    const { zone, value } = piece;
    if (piece.seat !== seat || !('at' in zone) || zone.at !== at) continue;
    if (zone.kind === 'altar') {
      altars++;
      influence += altarStrength(state, seat);
    } else {
      priests++;
      influence +=
        value === 'patriarch'
          ? patriarchStrength(state, seat)
          : value + zone.boost;
    }
  }
  return { influence, priests, altars, present: priests + altars > 0 };
}
