import { getCatalog } from '../engine/catalog';
import {
  localInfluence,
  divinePower,
  patriarchStrength,
} from '../engine/influence';
import { ownedPrivileges } from '../engine/privileges';
import { bank } from '../engine/resources';
import { position, previewOptions, preview, ranking } from '../engine/preview';
import type { Action, GameState, Place, Seat } from '../engine/types';
import type { View } from '../engine/view';

export function cardValue(view: View, id: string) {
  const data = getCatalog(view.catalog);
  const card = data.privileges.find((c) => c.id === id);
  if (card) return 6 + 3 * card.bonus;
  if (id === 'SUP') return 16;
  const miracle = data.miracles.find((c) => c.id === id);
  if (miracle?.sealed && !view.players[view.actor!].invocations) return 1;
  return Math.max(3, data.intrigues.find((c) => c.id === id)?.sale ?? 0);
}

function totals(s: GameState) {
  const altars = s.players.map(() => 0);
  const points = s.players.map(
    (p, i) =>
      36 * p.crowds +
      48 * p.invocations +
      5 * p.followers +
      p.coins +
      3 * p.hand.length +
      (s.supremacy?.owner === i ? 16 : 0) +
      ownedPrivileges(s, i as Seat).reduce(
        (sum, c) => sum + 6 + 3 * c.bonus,
        0,
      ),
  );
  for (const { seat, zone, value } of Object.values(s.pieces)) {
    if (zone.kind === 'altar') {
      altars[seat]++;
      points[seat] += 28;
    } else if (zone.kind !== 'stock' && value !== 'patriarch')
      points[seat] += 3 + value;
  }
  return s.players.map((p, i) => ({
    points: points[i],
    altars: altars[i],
    wins:
      Number(p.crowds >= 4) +
      Number(p.invocations === 2) +
      Number(altars[i] >= 5),
  }));
}

function benefit(
  s: GameState,
  a: Seat,
  at: Place,
  strength: number,
  coins = s.players[a].coins,
): number {
  const p = s.players[a],
    f = p.followers;
  const data = getCatalog(s.config.catalog);
  switch (at) {
    case 1:
      return s.piles.miracle.length ? 3 : 0;
    case 2: {
      let best = 0;
      for (let i = 3; i <= Math.min(13, coins); i++) {
        if (
          Object.values(s.pieces).some(
            ({ zone }) => zone.kind === 'board' && zone.at === i && zone.stake,
          )
        )
          continue;
        best = Math.max(
          best,
          benefit(
            s,
            a,
            i as Place,
            localInfluence(s, a, i as Place).influence,
            coins - i,
          ) - i,
        );
      }
      return best;
    }
    case 3:
      return f < 9 ? 5 : 0;
    case 4:
      return s.supremacy?.owner === a ? 0 : s.supremacy ? 24 : 16;
    case 5:
      return 4;
    case 6:
      return Math.min(6, bank(s));
    case 7: {
      if (coins < 5) return 0;
      let cost = Infinity,
        count = 0;
      const occupied = new Set<Place>();
      for (const { seat, zone } of Object.values(s.pieces))
        if (seat === a && zone.kind === 'altar') {
          occupied.add(zone.at);
          count++;
        }
      for (const { seat, zone, value } of Object.values(s.pieces))
        if (
          seat === a &&
          zone.kind === 'board' &&
          zone.at >= 7 &&
          value !== 'patriarch' &&
          !occupied.has(zone.at)
        )
          cost = Math.min(cost, 3 + value);
      return Math.max(0, 23 - cost + (count === 4 ? 1000 : 0));
    }
    case 8:
      return 0;
    case 9:
      return (
        Math.max(
          0,
          coins >= 5 ? 5 * Math.min(2, 9 - f) - 5 : 0,
          coins >= 11 ? 5 * Math.min(4, 9 - f) - 11 : 0,
        ) + (coins >= 5 && f < 7 ? 5 : 0)
      );
    case 10:
      return Math.max(
        0,
        ...data.privileges
          .filter((c) => s.market.includes(c.id))
          .map((c) => 6 + 3 * c.bonus),
      );
    case 11:
      return s.piles.intrigue.length ? 3 : 0;
    case 12:
      return f >= 2 && s.players.reduce((n, x) => n + x.crowds, 0) < 16
        ? 26 + (p.crowds === 3 ? 1000 : 0)
        : 0;
    case 13:
      return strength >= divinePower(s, a) && p.invocations < 2
        ? 48 + (p.invocations === 1 ? 1000 : 0)
        : 0;
  }
}

function expected(s: GameState, a: Seat, at: Place) {
  if (s.contest?.blocked) return 0;
  const r = ranking(s, at);
  if (r.winner === a) return benefit(s, a, at, r.influence[a]);
  return r.eligible.includes(a)
    ? Math.min(bank(s), getCatalog(s.config.catalog).places[at].alms)
    : 0;
}

export function scores(
  view: View,
  options: readonly Action[],
  expert: boolean,
) {
  const a = options[0].actor;
  if (view.window === 'keep' || view.window === 'give')
    return options.map(({ decision: d }) =>
      d.kind === 'give'
        ? -cardValue(view, d.card)
        : d.kind === 'keep'
          ? cardValue(view, d.card)
          : 0,
    );
  if (view.window === 'loseAltar')
    return options.map(({ decision: d }) =>
      d.kind === 'loseAltar' ? -Number(view.pieces[d.piece].value) : 0,
    );
  const initial = position(view, a);
  const p = initial.players[a];
  const before = totals(initial);
  const local =
    initial.contest && !initial.contest.result ? initial.contest.at : null;
  const prior = local ? expected(initial, a, local) : 0;
  const catalog = getCatalog(view.catalog);
  const baseline = new Map<Place, number>();
  function delta(s: GameState) {
    const after = totals(s);
    const diffs = after.map((v, i) => v.points - before[i].points);
    let score = diffs[a] - 0.5 * Math.max(...diffs.filter((_, i) => i !== a));
    score += 1000 * Math.max(0, after[a].wins - before[a].wins);
    if (after.some((v, i) => i !== a && before[i].wins && !v.wins))
      score += 500;
    if (local) score += expected(s, a, local) - prior;
    if (
      expert &&
      s.players[a].followers < p.followers &&
      [3, 5, 7].some((t) => p.followers >= t && s.players[a].followers < t)
    )
      score -= 8;
    return score;
  }
  function pose(s: GameState, at: Place, piece: string) {
    const r = ranking(s, at);
    const v = s.pieces[piece].value;
    const strength = v === 'patriarch' ? patriarchStrength(s, a) : v;
    if (!baseline.has(at)) baseline.set(at, expected(initial, a, at));
    const gain =
      r.winner === a
        ? benefit(s, a, at, r.influence[a])
        : Math.min(bank(s), catalog.places[at].alms);
    let score = delta(s) + gain - baseline.get(at)! - strength / 4;
    if (at === 3 && !p.followers && r.winner === a && !baseline.get(at))
      score += 30;
    if (expert) {
      if (gain >= 1000) score += 20;
      if (
        r.winner !== null &&
        r.winner !== a &&
        benefit(s, r.winner, at, r.influence[r.winner]) >= 1000
      )
        score -= 15;
    }
    return score;
  }
  function bestProject(start: GameState) {
    let layer = [start],
      best = -Infinity;
    while (layer.length) {
      const next: { s: GameState; score: number }[] = [];
      for (const current of layer) {
        const f = current.stack.at(-1);
        if (f?.kind !== 'select' || f.id === 'E2') {
          best = Math.max(best, delta(current));
          continue;
        }
        for (const option of previewOptions(current, a)) {
          const s = preview(current, option);
          const top = s.stack.at(-1);
          if (top?.kind === 'select') {
            const score = -top.picked.reduce(
              (n, c) =>
                n + (c.field === 'card' ? cardValue(view, String(c.value)) : 0),
              0,
            );
            next.push({ s, score });
          } else {
            let score = delta(s);
            if (f.id === 'L2' && option.decision.kind === 'pick')
              score += expected(
                s,
                a,
                Number(option.decision.choice.value) as Place,
              );
            if (f.id === 'N4' && view.piles.privilege) score += 6;
            best = Math.max(best, score);
          }
        }
      }
      layer = next
        .sort((x, y) => y.score - x.score)
        .slice(0, 16)
        .map((x) => x.s);
    }
    return best;
  }
  let firstPose = 0;
  if (view.window === 'celebration') {
    const s: GameState = {
      ...initial,
      stack: [{ kind: 'intention', queue: [a] }],
    };
    for (const op of previewOptions(s, a)) {
      const d = op.decision;
      if (d.kind === 'preach')
        firstPose = Math.max(firstPose, pose(preview(s, op), d.at, d.piece));
    }
  }
  const candidates = previewOptions(initial, a);
  return options.map(({ decision: d }, index) => {
    switch (d.kind) {
      case 'pray':
        return p.placements === 0 &&
          options.some((o) => o.decision.kind === 'preach')
          ? -Infinity
          : 0;
      case 'pass':
      case 'endTrade':
      case 'skipPrayer':
      case 'declineCelebration':
        return 0;
      case 'declineEffect':
        return view.window === 'community' && local === null && initial.contest
          ? Math.min(view.bank, catalog.places[initial.contest.at].alms)
          : 0;
    }
    const op = candidates[index];
    if (!op) return -Infinity;
    if (view.selection?.id === 'E2' && d.kind === 'pick')
      return -cardValue(view, String(d.choice.value));
    const s = preview(initial, op);
    if (d.kind === 'preach') return pose(s, d.at, d.piece);
    if (d.kind === 'celebrate') return delta(s) - firstPose - 10;
    if (d.kind === 'prayerEffect' && d.at === 3 && !p.followers) return 35;
    if (d.kind === 'takeEffect' && d.at === 11) return 3;
    if (
      d.kind === 'pick' &&
      view.selection?.id === 'L2' &&
      d.choice.field === 'place'
    )
      return delta(s) + expected(s, a, Number(d.choice.value) as Place);
    return bestProject(s);
  });
}
