import type { Change } from './balances';
import { phaseInfo, type PhaseNotice } from './phases';
import type { Entry, PlaceNote } from './storage';
import type { Place, PublicScore } from '../engine/types';

export type Placement = {
  piece: string;
  at: Place;
  actor: number;
  influence: NonNullable<Entry['influence']>;
};

export type Report = Pick<
  Entry,
  'actor' | 'card' | 'influence' | 'resources'
> & {
  title: string;
  phase?: PhaseNotice;
  placement?: Placement;
  notice?:
    | { kind: 'result'; place: Recap }
    | { kind: 'ability'; seat: number; id: string; entry: Entry };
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
      placedPiece,
      actor,
      card,
      influence,
      resources,
      turn,
      lines,
      at,
    } = log[i];
    if (phases) pages.unshift(...phases.map(phaseReport));
    if (resolution?.finished) {
      const place = recaps(log, turn).find((p) => p.at === resolution.at);
      if (place)
        pages.unshift({
          title: 'Lieu résolu',
          at: resolution.at,
          turn,
          lines: [],
          notice: { kind: 'result', place },
        });
    }
    if (resolution?.ability) {
      pages.unshift({
        title: 'Pouvoir divin',
        at: resolution.at,
        turn,
        lines,
        notice: { kind: 'ability', ...resolution.ability, entry: log[i] },
      });
    }
    if (resolution) continue;
    const placement =
      placedPiece && at && actor !== undefined && influence
        ? { piece: placedPiece, at: at as Place, actor, influence }
        : undefined;
    if (placement || opponent)
      pages.unshift({
        placement,
        actor,
        card,
        influence,
        resources,
        turn,
        lines,
        at,
        title: opponent ? opponent + ' a joué' : 'Dernière pose',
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

// Un seul passage par joueur, même si sa carte entraîne plusieurs réponses.
export function roundSteps(place?: Recap) {
  const steps: {
    revision: number;
    pass?: number;
    card?: string;
    power?: string;
    changes: Change[];
    notes: PlaceNote[];
    lines: string[];
  }[] = [];
  if (!place || place.score) return steps;
  for (const entry of place.entries) {
    const r = entry.resolution;
    if (!r) continue;
    const starts = r.pass != null || r.ability || r.playedCard;
    // Les sélections privées ne sont pas des interventions publiques.
    if (r.privateChoice || (!starts && !r.notes?.length && !entry.lines.length))
      continue;
    if (starts || !steps.length)
      steps.push({
        revision: entry.revision,
        pass: r.pass,
        card: r.playedCard ? entry.card : undefined,
        power: r.ability?.id,
        changes: [],
        notes: [],
        lines: [],
      });
    const step = steps[steps.length - 1];
    step.changes.push(...(r.changes ?? []));
    step.notes.push(...(r.notes ?? []));
    step.lines.push(...entry.lines);
  }
  return steps;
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
