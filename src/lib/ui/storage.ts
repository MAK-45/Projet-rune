import type { Balance, Change } from './balances';
import type { PublicScore } from '../engine/types';
import type { PhaseNotice } from './phases';
import { validTable, type Participant } from './session';
import { engine, type GameState } from '../engine';
import { assertInvariants } from '../engine/invariants';
import type { Store } from './themes/preferences';

export type PublicPlay = {
  id: string;
  variant?: 'followers' | 'coins';
  target?: string;
};
export type PlaceNote = {
  play?: PublicPlay;
  seat: number;
  text: string;
  kind: 'move' | 'gain' | 'alms' | 'resource';
};
export type Entry = {
  transaction?: string;
  tradeBalance?: number;
  commerce?: 'start' | 'step' | 'end';
  placedPiece?: string;
  forcedPass?: boolean;
  phases?: PhaseNotice[];
  actor?: number;
  influence?: { before: number; after: number };
  resources?: {
    followers: number;
    coins: number;
    crowds: number;
    cards: number;
    reserve?: import('./priests').Reserve;
  };
  opponent?: string;
  resolution?: {
    at: number;
    finished: boolean;
    effectSeat?: number;
    movements?: import('./priests').PriestMove[];
    highlights?: string[];
    score?: PublicScore;
    notes?: PlaceNote[];
    changes?: Change[];
    totals?: Balance[];
    pass?: number;
    playedCard?: boolean;
    privateChoice?: boolean;
    ability?: { seat: number; id: string };
  };
  turn: number;
  revision: number;
  lines: string[];
  at?: number;
  card?: string;
  cues: Cue[];
};
export type Cue = {
  at?: number;
  card?: string;
  kind: 'pose' | 'effect' | 'score' | 'card';
  title: string;
  token?: string;
  color?: GameState['players'][number]['color'];
  gain?: string;
};
export type Save = {
  version: 1;
  participants?: Participant[];
  id: string;
  names: string[];
  state: GameState;
  log: Entry[];
  visited: number[];
};
export const key = 'rune.game.local';
export function restore(store: Store): Save | null {
  const raw = store.getItem(key);
  if (!raw) return null;
  try {
    const save: Save = JSON.parse(raw);
    if (
      save.version !== 1 ||
      !save.id ||
      (save.participants !== undefined &&
        !validTable(save.participants, save.state.players.length)) ||
      !Array.isArray(save.names) ||
      save.names.length !== save.state.players.length ||
      save.names.some((n) => typeof n !== 'string' || !n.trim()) ||
      !Array.isArray(save.log) ||
      !Array.isArray(save.visited)
    )
      throw new Error();
    assertInvariants(save.state);
    engine.getLegalActions(save.state);
    return save;
  } catch {
    throw new Error(
      'Sauvegarde incompatible ou endommagée. Aucune partie n’a été chargée.',
    );
  }
}
