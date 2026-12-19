import type { GameState } from '../engine';
import { currentActor } from '../engine/frames';

export const phaseInfo = {
  celebration: [
    'Phase de célébration',
    'Le détenteur de la Suprématie peut choisir une récompense et se retirer pour ce tour.',
  ],
  placement: [
    'Phase de placement',
    'Touchez un lieu pour y placer un Prêtre. Choisissez de prier pour terminer vos poses du tour.',
  ],
  prayer: [
    'Phase de prière',
    'Les Foules permettent de choisir un effet de lieu avant de passer au commerce.',
  ],
  trade: [
    'Phase de commerce',
    'Après la prière, le joueur peut vendre des Intrigues ou acheter des Privilèges au Palais si ses ressources le permettent.',
  ],
  resolution: [
    'Phase de résolution',
    'Les lieux occupés sont disputés dans l’ordre de leurs numéros. Après la ronde, l’influence détermine normalement le vainqueur.',
  ],
  end: [
    'Fin du tour',
    'Les lieux sont résolus. Les conditions de victoire sont vérifiées avant le tour suivant.',
  ],
} as const;
export type PhaseNotice = {
  kind: keyof typeof phaseInfo;
  turn: number;
  actor?: number;
  at?: number;
};

export function currentPhase(state: GameState): PhaseNotice | undefined {
  const { turn, contest, stack } = state;
  if (state.outcome) return;
  if (contest) return { turn, kind: 'resolution', at: contest.at };
  const frame = stack.at(-1);
  if (!frame) return;
  const actor = currentActor(frame);
  if (frame.kind === 'celebration') return { turn, actor, kind: 'celebration' };
  if (frame.kind === 'intention') return { turn, actor, kind: 'placement' };
  if (frame.kind === 'trade') return { turn, actor, kind: 'trade' };
  return {
    turn,
    kind: 'prayer',
    actor,
  };
}

export function phaseChanges(
  before: GameState,
  after: GameState,
): PhaseNotice[] {
  const previous = currentPhase(before);
  const next = currentPhase(after);
  if (before.turn !== after.turn || after.outcome) {
    const changes: PhaseNotice[] = [];
    if (!before.contest)
      changes.push({ kind: 'resolution', turn: before.turn });
    changes.push({ kind: 'end', turn: before.turn });
    if (next) changes.push(next);
    return changes;
  }
  return next && previous?.kind !== next.kind ? [next] : [];
}
