import { phaseInfo, type PhaseNotice } from './phases';
import type { Entry } from './storage';
import { where } from './library';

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

// Les transitions automatiques peuvent clore plusieurs lieux avant de rendre la main.
export function reports(log: Entry[], revision: number) {
  const pages: Report[] = [];
  for (let i = log.length - 1; i >= 0 && log[i].revision > revision; i--) {
    const { resolution, turn, lines, opponent } = log[i];
    const notices = log[i].phases;
    if (notices) pages.unshift(...notices.map(phaseReport));
    const { actor, card, influence, resources } = log[i];
    const action = { actor, card, influence, resources, turn, lines };
    const title = opponent ? opponent + ' a joué' : undefined;
    if (!resolution) {
      if (title) pages.unshift({ ...action, title, at: log[i].at });
      continue;
    }
    const { at, finished } = resolution;
    if (finished) {
      const summary: string[] = [];
      for (
        let j = i;
        j >= 0 && log[j].turn === turn && log[j].resolution?.at === at;
        j--
      )
        summary.unshift(...log[j].resolution!.highlights);
      pages.unshift({
        turn,
        at,
        title: 'Bilan · ' + where(at),
        lines: summary.length ? summary : ['Aucun gain sur ce lieu.'],
      });
    }
    // Une passe imposée reste dans le journal. Seul le décompte peut nécessiter un écran.
    if (log[i].forcedPass) {
      if (!finished && lines.length > 1)
        pages.unshift({ turn, at, title: where(at), lines: lines.slice(1) });
      continue;
    }
    pages.unshift({ ...action, at, title: title ?? where(at) });
  }
  return pages;
}
