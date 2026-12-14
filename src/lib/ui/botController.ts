import { chooseAction } from '../ai/policy';
import { viewFor, type GameState } from '../engine';
import type { Seat } from '../engine/types';
import type { Participant } from './session';

export function decide(state: GameState, seats: Participant[], actor: Seat) {
  const bot = seats[actor];
  if (bot.role === 'human') throw new Error('Choix humain attendu.');
  const view = viewFor(state, actor);
  const { action, botRng } = chooseAction(
    view,
    view.options,
    bot.role,
    bot.rng,
  );
  const updated = seats.slice();
  updated[actor] = { role: bot.role, rng: botRng };
  return { action, updated };
}
