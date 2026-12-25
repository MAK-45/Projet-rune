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
  'actor' | 'card' | 'influence' | 'resources' | 'tradeBalance'
> & {
  title: string;
  phase?: PhaseNotice;
  placement?: Placement;
  notice?:
    | { kind: 'result'; place: Recap }
    | { kind: 'card'; seat: number; entry: Entry }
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
export function reports(log: Entry[], revision: number, solo = false) {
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
    if (phases)
      pages.unshift(
        ...phases
          .filter(
            (p) =>
              p.kind !== 'trade' &&
              p.kind !== 'prayer' &&
              !(
                log[i].commerce === 'end' &&
                p.kind === 'placement' &&
                p.turn === turn
              ),
          )
          .map(phaseReport),
      );
    if (log[i].commerce) {
      if (log[i].commerce === 'end' && (!solo || opponent)) {
        let start = i;
        while (
          start > 0 &&
          log[start].commerce !== 'start' &&
          log[start - 1].commerce &&
          log[start - 1].commerce !== 'end' &&
          log[start - 1].actor === actor &&
          log[start - 1].turn === turn
        )
          start--;
        const first = log[start].commerce === 'start' ? start + 1 : start;
        const actions = log
          .slice(first, i)
          .flatMap((e) => (e.transaction ? [e.transaction] : e.lines));
        pages.unshift({
          actor,
          turn,
          title: 'Bilan du commerce',
          tradeBalance: log[i].tradeBalance,
          lines: actions.length
            ? actions
            : ['Aucune transaction et aucun effet de prière.'],
        });
      }
      continue;
    }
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
    // Un pouvoir et ses cartes partagent une fiche, dans l’ordre des événements publics.
    const play = resolution?.notes?.find((note) => note.play);
    if (resolution?.ability) {
      pages.unshift({
        title: 'Pouvoir divin',
        at: resolution.at,
        turn,
        lines,
        notice: { kind: 'ability', ...resolution.ability, entry: log[i] },
      });
    } else if (resolution && play) {
      pages.unshift({
        title: 'Carte jouée',
        at: resolution.at,
        turn,
        lines,
        notice: { kind: 'card', seat: play.seat, entry: log[i] },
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
    forcedPass?: boolean;
    card?: string;
    power?: string;
    changes: Change[];
    notes: PlaceNote[];
    lines: string[];
  }[] = [];
  if (!place) return steps;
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
        forcedPass: entry.forcedPass,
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
    if (r.score) break;
  }
  return steps;
}

// Le décompte clôt la ronde. Les choix de récompense viennent ensuite.
export type RoundStep = ReturnType<typeof roundSteps>[number];
export function roundDecisions(place: Recap, seats: number) {
  const decisions = new Map<number, RoundStep | null>();
  for (const step of roundSteps(place)) {
    const seat = step.pass ?? step.notes[0]?.seat;
    if (seat !== undefined && (step.pass != null || step.power || step.card))
      decisions.set(seat, step);
  }
  for (let seat = 0; seat < seats; seat++)
    if (!decisions.has(seat)) decisions.set(seat, null);
  return decisions;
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

// Les variations publiques excluent déjà les pièces versées en aumône.
export function explanations(place: Recap, seat: number) {
  return place.entries.flatMap(({ resolution: r, forcedPass }) => {
    if (!r) return [];
    const notes = r.notes?.filter((n) => n.seat === seat) ?? [];
    const effect = r.effectSeat === seat;
    const reason = notes.some(
      (n) =>
        n.text === 'Renonce à l’effet' || n.text === 'Décline la Communauté',
    )
      ? 'Décision du lieu'
      : effect
        ? place.score?.winner === seat
          ? 'Récompense du lieu'
          : 'Effet de la Communauté'
        : 'Ronde';
    const lines = notes
      .filter((n) => n.kind !== 'alms' && n.text !== 'Communauté')
      .map((n) => n.text);
    if (effect && (place.at === 1 || place.at === 11)) {
      const index = lines.indexOf('+1 carte');
      if (index >= 0)
        lines[index] = place.at === 1 ? '+1 Miracle' : '+1 Intrigue';
    }
    if (r.pass === seat)
      lines.unshift(forcedPass ? 'Pas de décision' : 'Passe');
    const details = lines.length
      ? [{ label: reason, text: lines.join(' · ') }]
      : [];
    for (const n of notes)
      if (n.kind === 'alms') details.push({ label: 'Défaite', text: n.text });
    for (const m of r.movements ?? [])
      if (m.seat === seat && m.label !== 'Reçu de la réserve')
        details.push({
          label: m.label,
          text:
            (m.ready ? '+1 disponible' : '−1 disponible') +
            ' · ' +
            (m.chief ? 'Patriarche' : 'Prêtre de force ' + m.value),
        });
    return details;
  });
}
