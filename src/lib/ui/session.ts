import { botSeed, type Level } from '../ai/policy';

export const labels = {
  human: 'Humain',
  easy: 'IA · Facile',
  standard: 'IA · Moyen',
  expert: 'IA · Difficile',
} satisfies Record<'human' | Exclude<Level, 'random'>, string>;
export type Role = keyof typeof labels;
export type Participant =
  { role: 'human' } | { role: Exclude<Role, 'human'>; rng: number };

export function validTable(players: Participant[], count: number) {
  return (
    Array.isArray(players) &&
    players.length === count &&
    players.every(
      (p) =>
        p &&
        typeof p.role === 'string' &&
        Object.hasOwn(labels, p.role) &&
        (p.role === 'human' ||
          (Number.isInteger(p.rng) && p.rng >= 0 && p.rng <= 0xffffffff)),
    ) &&
    players.some((p) => p.role === 'human')
  );
}
export function participants(roles: Role[], seed: number, count: number) {
  const result: Participant[] = roles.map((role, i) =>
    role === 'human' ? { role } : { role, rng: botSeed(seed, i) },
  );
  if (!validTable(result, count))
    throw new Error(
      'Choisissez au moins un humain et un profil valide par siège.',
    );
  return result;
}
