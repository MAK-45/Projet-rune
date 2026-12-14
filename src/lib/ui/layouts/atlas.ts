import type { Place } from '../../engine/types';

// Coordonnées en pourcentage de la planche, indépendantes du format de l’écran.
export const sites: Record<Place, [number, number]> = {
  1: [82, 88],
  2: [49, 89],
  3: [50, 73],
  4: [50, 47],
  5: [17, 60],
  6: [83, 40],
  7: [83, 61],
  8: [17, 39],
  9: [16, 85],
  10: [76, 23],
  11: [21, 24],
  12: [21, 8],
  13: [83, 8],
};
export function cartouche(at: Place) {
  return at === 13
    ? 'Faille'
    : at === 11
      ? 'Nobles'
      : at === 7
        ? 'Artisans'
        : undefined;
}
export function vignette(at: Place) {
  // Centre une portion de la planche sur le lieu dans un cadre panoramique.
  const [x, y] = sites[at];
  return (
    'background-image:var(--atlas);background-size:320% auto;background-position:' +
    Math.max(0, Math.min(100, (3.2 * x - 50) / 2.2)) +
    '% ' +
    Math.max(0, Math.min(100, (9 * y - 50) / 8)) +
    '%'
  );
}
