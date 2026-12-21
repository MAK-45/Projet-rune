import type { GameState, View } from '../engine';
import type { Color } from '../engine/types';

export type Reserve = { values: number[]; patriarch?: number };
export function reserve(
  pieces: GameState['pieces'] | View['pieces'],
  seat: number,
  power: number,
): Reserve {
  const values: number[] = [];
  let patriarch: number | undefined;
  for (const p of Object.values(pieces)) {
    if (p.seat !== seat || p.zone.kind !== 'ready') continue;
    if (p.value === 'patriarch') patriarch = power;
    else values.push(p.value);
  }
  return { values: values.sort((a, b) => a - b), patriarch };
}
export const robes = {
  red: ['#a51e29', '#ffa095'],
  blue: ['#0963c2', '#8aceff'],
  yellow: ['#bf7c08', '#ffda79'],
  green: ['#0a874e', '#8cebb5'],
  black: ['#292534', '#e0d1ff'],
} satisfies Record<Color, string[]>;
