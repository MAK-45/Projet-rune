import { render } from 'svelte/server';
import PlaceSheet from '../../src/lib/ui/PlaceSheet.svelte';
import { reports } from '../../src/lib/ui/resolution';
import { expect, it } from 'vitest';
import { Table } from '../../src/lib/ui/controller';
import { setup } from '../engine/ability-fixtures';
import { deal } from '../engine/card-fixtures';
import { game, place } from '../engine/fixtures';
import { fixture, memory } from './fixtures';
import { key } from '../../src/lib/ui/storage';
import { atAction, board, projection } from '../../src/lib/ui/board';

it('UI02 confirme une seule pose, masque la main en passant et refuse la décision périmée', () => {
  const s = game();
  s.players[0].placements = 3;
  deal(s, 0, 'M1a');
  const { table, store } = fixture(s);
  expect(table.read()!.covered).toBe(true);
  const { view } = table.reveal(0)!;
  const a = atAction(view.options, 3, '0:2:a')!;
  expect(projection(view, a)).toMatchObject({
    from: 0,
    to: 2,
    paid: 1,
    followers: 1,
  });
  expect(atAction(view.options, 4, '0:2:a')).toBeUndefined();
  const next = table.submit(a)!;
  expect(next.covered).toBe(true);
  expect(next.view.actor).toBe(1);
  expect(next.log.at(-1)).toMatchObject({
    at: 3,
    cues: [
      {
        kind: 'pose',
        token: '2',
        color: s.players[0].color,
        title: expect.stringContaining('Alix'),
      },
    ],
  });
  expect(next.view.options).toEqual([]);
  expect(JSON.stringify(next)).not.toContain('M1a');
  expect(() => table.submit(a)).toThrow();
  expect(() => table.reveal(0)).toThrow();
  expect(new Table(() => store).load()).toEqual(next);
  table.reveal(1);
  expect(table.cover()!.view.seat).toBeNull();
});
it('INT01 reprise entre deux dons choisis, sans identifiant secret dans le journal', () => {
  const s = setup('Poseidon');
  place(s, '2:1:a');
  deal(s, 0, 'I6a', 'I4a');
  deal(s, 1, 'M1a', 'M1b');
  deal(s, 2, 'M2a', 'M2b');
  const { table, store } = fixture(s);
  const choose = table
    .reveal(0)!
    .view.options.find(
      (o) => o.decision.kind === 'ability' && o.decision.id === 'PSE2',
    )!;
  const pick = table
    .submit(choose)!
    .view.options.find(
      (o) => o.decision.kind === 'pick' && o.decision.choice.value === 'I6a',
    )!;
  expect(table.submit(pick)!.covered).toBe(true);
  const first = table.reveal(1)!;
  expect(first.view.recipient).toBe(0);
  table.submit(first.view.options[0]);
  const t = new Table(() => store);
  const between = t.load()!;
  expect(between.covered).toBe(true);
  expect(between.view.actor).toBe(2);
  expect(JSON.stringify(between)).not.toContain('M1a');
  const last = t.reveal(2)!;
  expect(last.view.window).toBe('give');
  const next = t.submit(last.view.options[0])!;
  expect(next.view.players[0]).toMatchObject({ coins: 8, followers: 0 });
  expect(JSON.stringify(next.log)).not.toContain('M1a');
});
it('UI03 les passes seules sont publiques et automatiques', () => {
  const s = game();
  place(s, '0:1:a', 3);
  s.players[1].rune = s.config.seats[1].rune = 'Uranus';
  s.players.forEach((p) => (p.coins = 0));
  s.stack = [{ kind: 'intention', queue: [0] }];
  const { table } = fixture(s);
  const v = table.reveal(0)!.view;
  const result = table.submit(
    v.options.find((o) => o.decision.kind === 'pray')!,
  )!;
  expect(
    result.log.flatMap((x) => x.lines).filter((line) => line.includes('passe')),
  ).toHaveLength(2);
  expect(result.view.window).toBe('winner');
  expect(result.log.at(-1)).toMatchObject({ at: 3, cues: [{ kind: 'score' }] });
  const effect = result.view.options.find(
    (o) => o.decision.kind === 'takeEffect',
  )!;
  const after = table.submit(effect)!;
  const pages = reports(after.log, result.view.revision);
  expect(pages.at(-1)?.title).toMatch(/Bilan/);
  expect(pages.at(-1)?.lines.join(' ')).toMatch(
    /Alix remporte.*Alix .*\+1 Fidèle/,
  );
  expect(reports(after.log, after.view.revision)).toEqual([]);
  expect(
    reports(result.log, v.revision).filter((p) =>
      p.lines.some((l) => l.includes('passe')),
    ),
  ).toHaveLength(2);
  expect(
    after.log.flatMap((e) => e.cues).find((c) => c.kind === 'effect'),
  ).toMatchObject({
    at: 3,
    gain: expect.stringContaining('+1 Fidèle'),
  });
});
it('UI04 version inconnue et stockage saturé', () => {
  const store = memory();
  store.setItem(key, '{"version":3}');
  const table = new Table(() => store);
  expect(table.load()).toBeNull();
  expect(table.warning).toMatch(/incompatible/);
  store.setItem = () => {
    throw new Error('quota');
  };
  table.start(game().config, ['Sam', 'Jo'], 'new');
  expect(table.read()!.warning).toContain('mémoire');
  expect(table.reveal(0)!.view.options.length).toBeGreaterThan(1);
});

it('INT02 conserve les trois révélations de Fortuna dans l’ordre pour les animations', () => {
  const s = setup('Fortuna', true);
  const top = ['I9a', 'I4a', 'I10a'];
  s.piles.intrigue = [
    ...top,
    ...s.piles.intrigue.filter((id) => !top.includes(id)),
  ];
  const { table } = fixture(s);
  const v = table.reveal(0)!.view;
  const start = v.options.find(
    ({ decision: d }) => d.kind === 'ability' && d.id === 'F3',
  )!;
  const choose = table.submit(start)!.view;
  const sacrifice = choose.options.find(
    ({ decision: d }) => d.kind === 'pick' && d.choice.value === '0:3:a',
  )!;
  const next = table.submit(sacrifice)!;
  expect(
    next.log
      .flatMap((entry) => entry.cues)
      .filter((c) => c.kind === 'card')
      .map((c) => c.card),
  ).toEqual(top);
});

it('TH05 le Port montre 2 contre 1 sans débiter le tarif de son effet', () => {
  const s = game();
  s.turn = 2;
  s.players[0].followers = 3;
  s.players[1].followers = 3;
  s.players[1].placements = 1;
  place(s, '1:1:a', 9);
  const { table } = fixture(s);
  const screen = table.reveal(0)!;
  const target = atAction(screen.view.options, 9, '0:2:a')!;
  expect(projection(screen.view, target)).toEqual({
    from: 0,
    to: 2,
    lead: true,
    followers: 3,
    paid: 0,
    tithe: 0,
  });
  expect(table.read()).toEqual(screen);
  expect(screen.view.players[0].coins).toBe(5);
});

it('la fiche du lieu propose les Prêtres autorisés et annonce la pose payante', () => {
  const state = game();
  state.players[0].placements = 3;
  const { table } = fixture(state);
  const screen = table.reveal(0)!;
  const tiles = board(screen.view, screen.names, []);
  const sheet = (index: number) =>
    render(PlaceSheet, { props: { screen, tile: tiles[index], ask: () => {} } })
      .body;
  expect(sheet(2)).toContain('Prêtre 2');
  expect(sheet(2)).toContain('−1 Fidèle');
  expect(sheet(3)).toContain('Aucune pose possible');
});
