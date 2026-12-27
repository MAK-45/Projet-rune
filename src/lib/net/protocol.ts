import type { Action, Config, View } from '../engine';
import type { Role } from '../ui/session';
import type { Entry } from '../ui/storage';
import type { PhaseNotice } from '../ui/phases';

export const protocol = 1;
export const catalog = 'prototype-1';
export type Login = {
  password: string;
  name: string;
  protocol: number;
  catalog: string;
};
export type Member = Config['seats'][number] & {
  id: number;
  name: string;
  role: Role;
  admin: boolean;
  ready: boolean;
  connected: boolean;
};
export type Snapshot = {
  code: string;
  members: Member[];
  me: number;
  paused: boolean;
  interrupted: boolean;
  failed: boolean;
  game?: {
    id: string;
    view: View;
    phase?: PhaseNotice;
    log: Entry[];
    logOffset: number;
    visited: number[];
  };
};
export type Command = {
  game: string;
  requestId: string;
  revision: number;
  decision: Action['decision'];
};
export type Control =
  | { kind: 'ready' | 'start' | 'reset' | 'pause' }
  | { kind: 'bot'; role: Exclude<Role, 'human'> }
  | { kind: 'up' | 'remove'; id: number }
  | { kind: 'edit'; id: number; color: Member['color']; rune: Member['rune'] };
export const messages = {
  FORBIDDEN: 'Seul l’administrateur peut gérer la partie.',
  CONFIG: 'Vérifiez les couleurs, les divinités et les confirmations.',
  STALE: 'La partie a avancé. Le plateau a été actualisé.',
  TURN: 'Ce n’est pas à vous de jouer.',
  INVALID: 'Cette action est indisponible.',
  PAUSED: 'La partie est suspendue.',
  ENDED: 'Cette partie est terminée.',
  VERSION: 'Version incompatible. Actualisez la page.',
};
export type Rejection = {
  code: keyof typeof messages;
  requestId?: string;
  currentRevision?: number;
};

// Une reconnexion ou une demande de synchronisation fournit le journal entier.
export function mergeSnapshot(previous: Snapshot | undefined, next: Snapshot) {
  const prior = previous?.game,
    game = next.game;
  if (!game) return next;
  if (prior?.id === game.id && prior.view.revision > game.view.revision)
    return previous;
  if (!game.logOffset) return next;
  if (prior?.id !== game.id || prior.log.length !== game.logOffset)
    return undefined;
  return {
    ...next,
    game: { ...game, logOffset: 0, log: prior.log.concat(game.log) },
  };
}
