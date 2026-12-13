import { availableIds } from './abilities';
import { reachedWays } from './endTurn';
import { secretCard } from './cards';
import { currentActor } from './frames';
import { divinePower, patriarchStrength } from './influence';
import { isPatriarchLying } from './intention';
import { placeRules } from './places';
import { altarStrength } from './privileges';
import { bank, available } from './resources';
import { createDecisionEngine } from './transition';
import type { GameState, Seat } from './types';

export const engine = createDecisionEngine(placeRules());

export function viewFor(state: GameState, seat: Seat | null) {
  const frame = state.stack.at(-1);
  const actor = frame && currentActor(frame);
  const active = actor === seat;
  const thresholds = reachedWays(state);
  const players = state.players.map(({ hand, ...player }, index) => {
    const s = index as Seat;
    const miracles = hand.filter(
      (id) => secretCard(state, id)?.family === 'miracle',
    ).length;
    return {
      ...player,
      miracles,
      intrigues: hand.length - miracles,
      abilities: availableIds(state, s),
      thresholds: thresholds[index],
      power: divinePower(state, s),
      patriarch: patriarchStrength(state, s),
      altar: altarStrength(state, s),
      lying: isPatriarchLying(state, s),
    };
  });
  const {
    turn,
    revision,
    first,
    lastWinner,
    celebrating,
    supremacy,
    contest,
    pieces,
    market,
    outcome,
  } = state;
  // Liste positive : aucun cadre interne ni journal ne traverse la frontière.
  return structuredClone({
    turn,
    revision,
    first,
    lastWinner,
    celebrating,
    supremacy,
    contest,
    pieces,
    market,
    outcome,
    players,
    actor,
    seat,
    catalog: state.config.catalog,
    bank: bank(state),
    crowds: available(state, 0, 'crowds'),
    piles: {
      intrigue: state.piles.intrigue.length,
      miracle: state.piles.miracle.length,
      privilege: state.piles.privilege.length,
    },
    hand: seat === null ? [] : state.players[seat].hand,
    recipient: active && frame?.kind === 'give' ? frame.to : null,
    window: active ? frame?.kind : undefined,
    selection: active && frame?.kind === 'select' ? frame : undefined,
    drawn: active && frame?.kind === 'keep' ? frame.drawn : [],
    options: active ? engine.getLegalActions(state) : [],
  });
}
export type View = ReturnType<typeof viewFor>;
