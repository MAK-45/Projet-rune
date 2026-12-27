import { reserve } from './priests';
import { patriarchStrength } from '../engine/influence';
import { phaseChanges } from './phases';
import { engine, type Action } from '../engine';
import { record } from './log';
import type { Save } from './storage';

export function advance(
  save: Save,
  action: Action,
  seats = save.participants,
  automatic = false,
): Save {
  const { state, events } = engine.transition(save.state, action);
  const { entry, visited } = record(save.state, state, events, save.names);
  if (automatic && action.decision.kind === 'pass') entry.forcedPass = true;
  const kind = action.decision.kind;
  if (kind === 'pray' || save.state.stack.some((f) => f.kind === 'trade')) {
    entry.commerce =
      kind === 'pray' ? 'start' : kind === 'endTrade' ? 'end' : 'step';
    entry.actor = action.actor;
  }
  const phases = phaseChanges(save.state, state);
  if (phases.length) entry.phases = phases;
  const participant = seats?.[action.actor];
  if (
    entry.resolution ||
    action.decision.kind === 'preach' ||
    (participant && participant.role !== 'human')
  ) {
    entry.actor = action.actor;
    const { followers, coins, crowds, hand } = state.players[action.actor];
    entry.resources = {
      followers,
      coins,
      crowds,
      cards: hand.length,
      reserve: reserve(
        state.pieces,
        action.actor,
        patriarchStrength(state, action.actor),
      ),
    };
  }
  if (!entry.forcedPass && participant && participant.role !== 'human') {
    entry.opponent = save.names[action.actor];
    if (!entry.lines.length) {
      if (entry.resolution) entry.resolution.privateChoice = true;
      entry.lines.push(entry.opponent + ' a effectué un choix privé.');
    }
  }
  return {
    ...save,
    participants: seats,
    state,
    log:
      entry.lines.length ||
      entry.phases ||
      entry.resolution?.finished ||
      entry.resolution?.changes?.length
        ? [...save.log, entry]
        : save.log,
    visited:
      state.turn === save.state.turn ? [...save.visited, ...visited] : [],
  };
}
