import { phaseInfo, type PhaseNotice } from './phases';
import type { Entry, PlaceNote } from './storage';
import type { PublicScore } from '../engine/types';

export type Report = Pick<
  Entry,
  'actor' | 'card' | 'influence' | 'resources'
> & {
  title: string;
  phase?: PhaseNotice;
  at?: number;
  lines: string[];
  turn: number;
};

export function phaseReport(phase: PhaseNotice): Report {
  const [title, description] = phaseInfo[phase.kind];
  return { phase, title, turn: phase.turn, lines: [description] };
}

// Une seule annonce par changement de phase. En ronde, le lieu conserve ses propres nouvelles.
export function reports(log: Entry[], revision: number) {
  const pages: Report[] = [];
  for (let i = log.length - 1; i >= 0 && log[i].revision > revision; i--) {
    const {
      resolution,
      phases,
      opponent,
      actor,
      card,
      influence,
      resources,
      turn,
      lines,
      at,
    } = log[i];
    if (phases) pages.unshift(...phases.map(phaseReport));
    if (opponent && !resolution)
      pages.unshift({
        actor,
        card,
        influence,
        resources,
        turn,
        lines,
        at,
        title: opponent + ' a joué',
      });
  }
  return pages;
}

export type Recap = {
  at: number;
  turn: number;
  score?: PublicScore;
  finished: boolean;
  notes: PlaceNote[];
  entries: Entry[];
};

// Les effets imbriqués (dont une mise vers un autre lieu) restent rattachés au lieu d'origine.
export function recaps(log: Entry[], turn: number) {
  const places = new Map<number, Recap>();
  for (const entry of log) {
    const r = entry.resolution;
    if (entry.turn !== turn || !r) continue;
    const place: Recap = places.get(r.at) ?? {
      at: r.at,
      turn,
      finished: false,
      notes: [],
      entries: [],
    };
    place.finished = r.finished;
    place.score ??= r.score;
    place.notes.push(...(r.notes ?? []));
    place.entries.push(entry);
    places.set(r.at, place);
  }
  return [...places.values()];
}

export function notesBySeat(place: Recap) {
  const rows = new Map<number, string[]>();
  for (const { seat, text } of place.notes) {
    const row = rows.get(seat) ?? [];
    row.push(text);
    rows.set(seat, row);
  }
  const winner = place.score?.winner;
  return [...rows].sort(
    ([a], [b]) => Number(b === winner) - Number(a === winner),
  );
}

export function verdict(score: PublicScore) {
  if (score.winner === null) return 'Aucun vainqueur';
  if (score.priority === 'control') return 'Prise de contrôle';
  if (score.priority === 'stake') return 'Mise prioritaire';
  const winner = score.standings.find((s) => s.seat === score.winner);
  const tie = score.standings.some(
    (s) => s.seat !== score.winner && s.influence === winner?.influence,
  );
  if (score.priority === 'inverted')
    return tie
      ? 'Calice · PD la plus faible'
      : 'Calice · influence la plus faible';
  if (tie) return 'Égalité · PD la plus forte';
  return score.standings.length === 1
    ? 'Seul culte en lice'
    : 'Influence la plus forte';
}
