import { readFileSync, writeFileSync } from 'node:fs';
import type { Result } from './simulate';

function rate(wins: number, n: number) {
  if (!n) return { wins, n, interval: null };
  const p = wins / n,
    z = 1.96,
    den = 1 + (z * z) / n,
    center = (p + (z * z) / (2 * n)) / den;
  const radius = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / den;
  return {
    wins,
    n,
    interval: [Math.max(0, center - radius), Math.min(1, center + radius)],
  };
}

function stats(rows: Result[]) {
  const ended = rows.filter((r) => !r.error && r.outcome);
  const turns = ended.map((r) => r.turns).sort((a, b) => a - b);
  const percentile = (q: number) =>
    turns[Math.ceil(q * turns.length) - 1] ?? null;
  const sum = (value: (r: Result) => number) =>
    rows.reduce((n, r) => n + value(r), 0);
  const crowds = ended.filter((r) => r.firstCrowd);
  const runes = new Set(rows.flatMap((r) => r.runes));
  const ways: Record<string, number> = {};
  for (const r of ended) {
    const key = r.outcome!.ways.join('+');
    ways[key] = (ways[key] ?? 0) + 1;
  }
  return {
    started: rows.length,
    finished: ended.length,
    errors: rows.length - ended.length,
    median: percentile(0.5),
    p95: percentile(0.95),
    actions: sum((r) => r.actions),
    passes: sum((r) => r.passes),
    stalled: sum((r) => r.stalled),
    repeated: sum((r) => r.repeated),
    zero: sum((r) => r.zero.reduce((a, b) => a + b, 0)),
    shortages: Object.fromEntries(
      Object.keys(rows[0]?.shortages ?? {}).map((k) => [
        k,
        sum((r) => r.shortages[k as keyof Result['shortages']]),
      ]),
    ),
    ways,
    flips: sum((r) => r.flips.length),
    firstDark: rows.flatMap((r) => r.flips.slice(0, 1).map((f) => f.turn)),
    firstCrowd: rate(
      crowds.filter((r) => r.firstCrowd!.seat === r.outcome!.winner).length,
      crowds.length,
    ),
    firstPlayer: rate(
      ended.filter((r) => r.first === r.outcome!.winner).length,
      ended.length,
    ),
    runes: Object.fromEntries(
      [...runes].map((rune) => [
        rune,
        rate(
          ended.filter((r) => r.runes[r.outcome!.winner] === rune).length,
          ended.filter((r) => r.runes.includes(rune)).length,
        ),
      ]),
    ),
  };
}

export function report(rows: Result[]) {
  function group(key: (r: Result) => string) {
    const groups = Map.groupBy(rows, key);
    return Object.fromEntries([...groups].map(([name, g]) => [name, stats(g)]));
  }
  return {
    total: stats(rows),
    byLevel: group((r) => r.level),
    byCount: group((r) => r.level + '-' + r.players),
    byComposition: group((r) => r.level + '-' + r.runes.join('/')),
    games: rows,
  };
}
export function writeReport(dir: string, rows: Result[]) {
  const data = report(rows);
  writeFileSync(dir + '/report.json', JSON.stringify(data, null, 2));
  return data;
}
if (import.meta.main) {
  const dir = process.argv[2];
  const data = writeReport(
    dir,
    JSON.parse(readFileSync(dir + '/results.json', 'utf8')),
  );
  console.table(
    Object.entries(data.byCount).map(
      ([group, { started, finished, errors, median, p95 }]) => ({
        group,
        started,
        finished,
        errors,
        median,
        p95,
      }),
    ),
  );
  if (data.total.errors) process.exitCode = 1;
}
