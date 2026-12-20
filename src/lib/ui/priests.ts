import type { GameState, View } from '../engine';
import type { Rune } from '../engine/types';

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
  Orcus: ['#cc8224', '#ffe094'],
  Saturne: ['#087977', '#7ffaea'],
  Minerve: ['#a01733', '#ff9098'],
  Mercure: ['#923807', '#ffb33a'],
  Fortuna: ['#712576', '#ec9bfa'],
  Mars: ['#224692', '#85caff'],
  Uranus: ['#63517e', '#e7d8ff'],
  Poseidon: ['#68757c', '#f5faf7'],
} satisfies Record<Rune, string[]>;
