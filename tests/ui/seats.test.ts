import { expect, it } from 'vitest';
import { configure, seats, issue } from '../../src/lib/ui/setup';
import { participants, validTable } from '../../src/lib/ui/session';
import { Table } from '../../src/lib/ui/controller';
import { key } from '../../src/lib/ui/storage';
import { memory } from './fixtures';
it.each([2, 3, 4, 5])(
  'UI04 configure %i sièges et préserve leur ordre',
  (count) => {
    const rows = seats(count);
    for (const row of rows.slice(1)) row.role = 'standard';
    rows[1].role = 'expert';
    rows.reverse();
    const { config, names, roles } = configure(rows, '0', () => 1);
    expect(names[0]).toBe('IA 1');
    expect(config.seats[0]).not.toHaveProperty('role');
    const store = memory();
    new Table(() => store).start(config, names, 'test', roles);
    const saved = JSON.parse(store.getItem(key)!);
    expect(saved.participants).toEqual(participants(roles, 0, count));
    expect(saved.participants.at(-1)).toEqual({ role: 'human' });
    expect(saved.participants.at(-2).role).toBe('expert');
  },
);
it('exige un humain et refuse les profils ou flux invalides', () => {
  const rows = seats(2);
  rows.forEach((p) => (p.role = 'easy'));
  expect(issue(rows, '')).toMatch(/humain/);
  expect(() => participants(['easy', 'expert'], 1, 2)).toThrow();
  expect(validTable([{ role: 'human' }, { role: 'easy', rng: -1 }], 2)).toBe(
    false,
  );
});
it('rejette une sauvegarde IA dont le flux est manquant', () => {
  const store = memory();
  const rows = seats(2);
  rows[0].role = 'expert';
  const { config, names, roles } = configure(rows, '7', () => 7);
  new Table(() => store).start(config, names, 'bad', roles);
  const save = JSON.parse(store.getItem(key)!);
  delete save.participants[0].rng;
  store.setItem(key, JSON.stringify(save));
  const restored = new Table(() => store);
  expect(restored.load()).toBeNull();
  expect(restored.warning).toMatch(/Sauvegarde incompatible/);
});
