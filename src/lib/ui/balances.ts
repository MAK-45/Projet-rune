import { reserve, type Reserve } from './priests';
import { patriarchStrength, divinePower } from '../engine/influence';
import type { Seat } from '../engine/types';
import type { GameState } from '../engine';
import type { Entry } from './storage';

export const labels = {
  coins: 'Pièces',
  followers: 'Fidèles',
  cards: 'Cartes',
  ready: 'Prêtres disponibles',
  altars: 'Autels',
  crowds: 'Foules',
  invocations: 'Invocations',
  privileges: 'Privilèges',
  supremacy: 'Suprématie',
} as const;
export type Resource = keyof typeof labels;
export type Balance = Record<Resource, number> & {
  power: number;
  reserve?: Reserve;
};
export type Change = { seat: number; key: Resource; amount: number };
export const keys = Object.keys(labels) as Resource[];

// Ne conserver que les compteurs publics. Le journal peut être lu après plusieurs lieux automatiques.
function balances(state: GameState): Balance[] {
  const rows = state.players.map((p, seat) => ({
    power: divinePower(state, seat as Seat),
    coins: p.coins,
    followers: p.followers,
    crowds: p.crowds,
    invocations: p.invocations,
    cards: p.hand.length,
    privileges: p.privileges.length,
    supremacy: Number(state.supremacy?.owner === seat),
    altars: 0,
    ready: 0,
  }));
  for (const { seat, zone } of Object.values(state.pieces)) {
    if (zone.kind === 'altar') rows[seat].altars++;
    if (zone.kind === 'ready') rows[seat].ready++;
  }
  return rows;
}

export function movement(
  before: GameState,
  after: GameState,
  finished: boolean,
) {
  const initial = balances(before);
  const final = balances(after);
  const changes: Change[] = [];
  final.forEach((row, seat) => {
    for (const key of keys) {
      const amount = row[key] - initial[seat][key];
      if (amount) changes.push({ seat, key, amount });
    }
  });
  if (finished)
    final.forEach(
      (row, i) =>
        (row.reserve = reserve(
          after.pieces,
          i,
          patriarchStrength(after, i as Seat),
        )),
    );
  return { changes, totals: finished ? final : undefined };
}

// Garder les dépenses et les recettes distinctes même si elles s’annulent.
export function playerBalances(entries: Entry[]) {
  const totals = entries.at(-1)?.resolution?.totals ?? [];
  const changes = entries.flatMap((e) => e.resolution?.changes ?? []);
  return totals.map((row, seat) =>
    keys.map((key) => {
      let gain = 0,
        loss = 0;
      for (const c of changes) {
        if (c.seat !== seat || c.key !== key) continue;
        if (c.amount > 0) gain += c.amount;
        else loss += c.amount;
      }
      return { key, label: labels[key], value: row[key], gain, loss };
    }),
  );
}
