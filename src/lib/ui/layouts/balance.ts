import type { View } from '../../engine';
import { atAction, placementChoices, projection, type Tile } from '../board';

// Le Prêtre reste sélectionné quand on change de lieu, y compris pour consulter un seuil.
export function forecasts(view: View, tiles: Tile[], piece?: string) {
  const first = view.options.find(
    (a) => a.decision.kind === 'preach',
  )?.decision;
  const priests =
    first?.kind === 'preach' ? placementChoices(view, first.at) : [];
  const selected = priests.find((p) => p.piece === piece) ?? priests[0];
  const rows = tiles.map((tile) => {
    const action = selected && atAction(view.options, tile.at, selected.piece);
    return { tile, action, impact: action && projection(view, action) };
  });
  const accessible = rows.filter((r) => r.impact);
  const ahead = accessible.filter((r) => r.impact?.lead);
  return { priests, selected, groups: [rows, accessible, ahead] };
}

export const numberLabel = (n: number) => String(n).padStart(2, '0');
export const abbreviated = [
  'Ruines',
  'Bas-fonds',
  'Taudis',
  'Forum',
  'Temples',
  'Marché',
  'Artisans',
  'Académie',
  'Port',
  'Palais',
  'Nobles',
  'Caserne',
  'Faille',
];
export const marks = [
  'M3 20h18M5 17h4V8L5 6zM14 17h4v-5l-4 2zM3 3h8v3H3zM12 9l2-4 4 2',
  'M2 19V9Q12-2 22 9V19M7 19v-7a5 5 0 0 1 10 0v7M2 19h20M12 9v9m-3-7v7m6-7v7',
  'M1 12l6-6 6 6M3 11v9h8v-9M10 8l6-5 7 6M14 20h7V8M6 20v-5h2v5M15 10h2v2h-2Z',
  'M2 21h20M4 18h16M5 15V9m5 6V9m4 6V9m5 6V9M2 7h20L12 2Z',
  'M2 21H22M5 18V11h14v7M8 11V8l4-6 4 6v3M3 11l9-4 9 4M10 18v-4h4v4',
  'M4 11v10h16V11M2 10l3-7h14l3 7q-2 4-5 0-2 4-5 0-3 4-5 0-3 4-5 0M8 21v-6h8v6M9 3l-2 7m8-7 2 7',
  'M2 6h20l-5 6h-3v4l5 4H5l5-4v-4H7Z M7 3h10',
  'M2 5q5-2 10 2 5-4 10-2v14q-5-2-10 2-5-4-10-2Z M12 7v14M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
  'M12 7a2.5 2.5 0 1 0-.1 0M12 7v14M7 10h10M2 14q10 15 20 0M2 18v-4l4 1m12 0 4-1v4',
  'M2 6l5 4 5-7 5 7 5-4-3 12H5ZM6 21h12',
  'M2 12Q12-3 22 12 12 27 2 12ZM12 8a4 4 0 1 0 .1 0M12 2v2m0 16v2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  'M4 21h16V4h-4v4h-2V4h-4v4H8V4H4ZM9 21v-5a3 3 0 0 1 6 0v5',
  'M14 1 4 14h7l-1 9 10-14h-7ZM5 4 3 8M21 16l-3 4',
];
