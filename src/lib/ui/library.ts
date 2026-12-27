import { base } from '$app/paths';
import { cardInfo as describe } from './cardText';
export { cards, data, locations, short, where } from './cardText';
import type { Rune } from '../engine/types';
import { themeFor } from './themes/registry';
import { deities } from './deities';

function artwork(theme: ReturnType<typeof themeFor>) {
  if (typeof theme.sharedArt === 'string') return themeFor(theme.sharedArt);
  return theme.sharedArt ? themeFor() : theme;
}
export function placeArt(at: number, theme = themeFor()) {
  if (at > 13) return base + '/obsidienne/lieu-' + at + '.webp';
  theme = artwork(theme);
  const file = theme.art?.[at];
  return file ? base + '/' + theme.id + '/' + file : base + '/rune.svg';
}
export function portrait(rune: Rune | 'random', theme = themeFor()) {
  theme = artwork(theme);
  const file = rune !== 'random' && theme.portraits?.[rune];
  if (file) return base + '/' + theme.id + '/' + file;
  return (
    base +
    '/obsidienne/portrait-' +
    (rune === 'random'
      ? 16
      : deities[rune].normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()) +
    '.webp'
  );
}

export function cardInfo(id: string) {
  const card = describe(id, placeArt);
  return {
    ...card,
    art: card.art.startsWith('/obsidienne/') ? base + card.art : card.art,
  };
}
export const ways = {
  altars: '5 Autels',
  crowds: '4 Foules',
  invocations: '2 Invocations',
};
