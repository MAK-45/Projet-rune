import type { EventRecord, Seat } from './types';

export function eventsFor(events: readonly EventRecord[], seat: Seat | null) {
  return events
    .filter(
      (e) =>
        e.audience === 'public' || (seat !== null && e.audience.includes(seat)),
    )
    .map((e) => ({
      code: e.code,
      values: [...e.values],
      ...(e.score && { score: structuredClone(e.score) }),
    }));
}
