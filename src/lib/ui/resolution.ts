import type { Entry } from './storage';
import { where } from './library';

export type Report = {
  title: string;
  at: number;
  lines: string[];
  turn: number;
};

// Les transitions automatiques peuvent clore plusieurs lieux avant de rendre la main.
export function reports(log: Entry[], revision: number) {
  const pages: Report[] = [];
  for (let i = log.length - 1; i >= 0 && log[i].revision > revision; i--) {
    const { resolution, turn, lines } = log[i];
    if (!resolution) continue;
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
    pages.unshift({ turn, at, title: where(at), lines });
  }
  return pages;
}
