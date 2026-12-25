import { getCatalog } from '../engine/catalog';
import type { Place, Rune } from '../engine/types';
import { themeFor } from './themes/registry';
import { effects } from './descriptions';
import { deities } from './deities';

export const data = getCatalog('prototype-1');
export const locations = Object.keys(data.places).map(Number) as Place[];
export const where = (n: number | string) =>
  data.places[Number(n) as Place]?.name ?? '';
export const short = (at: Place) =>
  at === 7 ? 'Artisans' : at === 11 ? 'Quartier noble' : where(at);
function artwork(theme: ReturnType<typeof themeFor>) {
  if (typeof theme.sharedArt === 'string') return themeFor(theme.sharedArt);
  return theme.sharedArt ? themeFor() : theme;
}
export function placeArt(at: number, theme = themeFor()) {
  if (at > 13) return '/obsidienne/lieu-' + at + '.webp';
  theme = artwork(theme);
  const file = theme.art?.[at];
  return file ? '/' + theme.id + '/' + file : '/rune.svg';
}
export function portrait(rune: Rune | 'random', theme = themeFor()) {
  theme = artwork(theme);
  const file = rune !== 'random' && theme.portraits?.[rune];
  if (file) return '/' + theme.id + '/' + file;
  return (
    '/obsidienne/portrait-' +
    (rune === 'random'
      ? 16
      : deities[rune].normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()) +
    '.webp'
  );
}
export const cards = [...data.miracles, ...data.intrigues, ...data.privileges];
const byId = new Map(cards.map((c) => [c.id, c]));
export function cardInfo(id: string) {
  if (id === 'SUP')
    return {
      title: 'Suprématie',
      kind: 'Faveur',
      text: 'Patriarche +7. Dès le tour suivant, célébrez une fois pour une récompense en renonçant à votre tour.',
      note: 'Unique',
      sealed: false,
      art: placeArt(14),
    };
  const c = byId.get(id);
  if (!c) throw new Error('Carte inconnue');
  const n = Number(c.effect.slice(1));
  let art =
    '/obsidienne/carte-' +
    (n + { miracle: 0, intrigue: 7, privilege: 18 }[c.family]) +
    '.webp';
  let text = effects[c.effect],
    note: string,
    sealed = false;
  if (c.family === 'privilege') {
    note = c.price + ' pièces · Patriarche +' + c.bonus;
    switch (c.effect) {
      case 'P1':
        art = '/obsidienne/portrait-' + (c.place + 2) + '.webp';
        text =
          'Prêchez sans seuil de Fidèles au lieu ' +
          c.place +
          ' (' +
          where(c.place) +
          ').';
        break;
      case 'P2':
        text = 'Votre pose de rang ' + c.rank + ' est gratuite à chaque tour.';
        break;
      case 'P3':
        art = placeArt(c.place);
        text =
          'Avec au moins 1 d’influence ici, si vous perdez, choisissez l’effet au lieu de l’Aumône.';
        break;
      case 'P4':
        text =
          'Recevez 1 pièce par pose adverse, si possible. Lieux concernés — ' +
          c.places.map(where).join(', ') +
          '.';
        break;
      case 'P5':
        text = 'Gagnez 1 Fidèle après chaque Intrigue que vous jouez.';
        break;
      case 'P6':
        text = 'Tous vos Autels valent désormais 5 d’influence au lieu de 4.';
        break;
      case 'P7':
        text = 'Gagnez 3 pièces après chaque Miracle que vous jouez.';
        break;
    }
  } else {
    sealed = c.sealed;
    note =
      c.family === 'intrigue' ? 'Vente · ' + c.sale + ' pièces' : 'En ronde';
    if (c.effect === 'M3')
      text =
        'Ajoutez +' +
        c.boost +
        ' à un de vos jetons ici jusqu’à son départ du lieu.';
    if (c.effect === 'M7')
      text =
        'Gagnez ' +
        c.followers +
        ' Fidèle' +
        (c.followers === 1 ? '' : 's') +
        ' ou ' +
        c.coins +
        ' pièces.';
  }
  return {
    title: c.name,
    hint:
      c.effect === 'M3'
        ? '+' + c.boost + ' influence'
        : c.effect === 'I2'
          ? '−2 par jeton'
          : undefined,
    kind: { privilege: 'Privilège', intrigue: 'Intrigue', miracle: 'Miracle' }[
      c.family
    ],
    art,
    note,
    text,
    sealed,
  };
}
export const ways = {
  altars: '5 Autels',
  crowds: '4 Foules',
  invocations: '2 Invocations',
};
