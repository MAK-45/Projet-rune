import { labels, type Role } from './session';
import { getCatalog } from '../engine/catalog';
import type { Config, Rune, Color } from '../engine/types';

export const colors = {
  red: { label: 'Rouge', symbol: '▲', tone: 'var(--player-red, #ff9285)' },
  blue: { label: 'Bleu', symbol: '≈', tone: 'var(--player-blue, #86c8ff)' },
  yellow: {
    label: 'Jaune',
    symbol: '☀',
    tone: 'var(--player-yellow, #ffd366)',
  },
  green: { label: 'Vert', symbol: '❧', tone: 'var(--player-green, #84eeb5)' },
  black: { label: 'Noir', symbol: '◈', tone: 'var(--player-black, #e0d1ff)' },
};
export const runes = Object.keys(getCatalog('prototype-1').power) as Rune[];
export type Identity = Config['seats'][number] & {
  name: string;
  id: number;
  role: Role;
  theme: string | null;
};
const recommended: Record<number, Rune[]> = {
  2: ['Mercure', 'Mars'],
  3: ['Minerve', 'Saturne', 'Fortuna'],
  4: ['Orcus', 'Poseidon', 'Saturne', 'Uranus'],
};
export function seats(count: number): Identity[] {
  return (Object.keys(colors) as Color[]).slice(0, count).map((color, id) => ({
    id,
    name: '',
    role: 'human',
    theme: null,
    color,
    rune: recommended[count]?.[id] ?? 'random',
  }));
}
export function names(players: Identity[]) {
  return players.map(
    ({ name, role }, i) =>
      name.trim() || (role === 'human' ? 'Joueur ' : 'IA ') + (i + 1),
  );
}
export function issue(players: Identity[], seed: string) {
  const nicknames = names(players).map((n) =>
    n.normalize().toLocaleLowerCase('fr'),
  );
  if (players.length < 2 || players.length > 5)
    return 'Choisissez entre 2 et 5 joueurs.';
  if (
    new Set(nicknames).size !== players.length ||
    nicknames.some((n) => n.length > 16)
  )
    return 'Chaque pseudo doit être distinct et faire au plus 16 caractères.';
  if (new Set(players.map((p) => p.color)).size !== players.length)
    return 'Les couleurs doivent être distinctes.';
  if (!players.some((p) => p.role === 'human'))
    return 'Gardez au moins un joueur humain.';
  if (players.some((p) => !Object.hasOwn(labels, p.role)))
    return 'Profil inconnu.';
  const fixed = players.map((p) => p.rune).filter((r) => r !== 'random');
  if (new Set(fixed).size !== fixed.length)
    return 'Choisissez une divinité différente pour chaque joueur.';
  if (seed && (!/^\d+$/.test(seed) || Number(seed) > 0xffffffff))
    return 'La graine doit être un entier de 0 à 4 294 967 295.';
  return '';
}
export function configure(
  players: Identity[],
  seed: string,
  random: () => number,
) {
  const error = issue(players, seed);
  if (error) throw new Error(error);
  const config: Config = {
    seed: seed ? Number(seed) : random(),
    catalog: 'prototype-1',
    rules: 'prototype-1',
    seats: players.map(({ rune, color }) => ({ rune, color })),
  };
  return {
    config,
    names: names(players),
    roles: players.map((p) => p.role),
    choices: players.map((p) => (p.role === 'human' ? p.theme : null)),
  };
}
export function swapColor(players: Identity[], row: Identity, color: Color) {
  const other = players.find((p) => p.color === color);
  if (other) other.color = row.color;
  row.color = color;
}
