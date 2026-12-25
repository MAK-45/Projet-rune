import { existsSync } from 'node:fs';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';
import { fixture, memory } from './fixtures';
import { config, game, place } from '../engine/fixtures';
import { deal } from '../engine/card-fixtures';
import { Table } from '../../src/lib/ui/controller';
import { board, projection } from '../../src/lib/ui/board';
import { forecasts } from '../../src/lib/ui/layouts/balance';
import { key } from '../../src/lib/ui/storage';
import { locations, placeArt, portrait } from '../../src/lib/ui/library';
import { themes } from '../../src/lib/ui/themes/registry';
import Board from '../../src/lib/ui/Board.svelte';
import PlacementBoard from '../../src/lib/ui/PlacementBoard.svelte';

const noop = () => {};
it.each(themes.filter((t) => t.layout === 'balance'))(
  'TH05 · $id projette les poses du moteur et protège les cartes des autres joueurs',
  (theme) => {
    const state = game();
    place(state, '1:2:a', 3);
    deal(state, 1, 'M1a');
    const { table, store } = fixture(state);
    const before = store.getItem(key);
    table.reveal(0);
    const screen = table.setSeatTheme(theme.id)!;
    const { view } = screen;
    const tiles = board(view, screen.names, []);
    const html = render(Board, {
      props: { screen, cover: noop, submit: noop },
    }).body;
    expect(html.match(/data-at="/g)).toHaveLength(13);
    expect(html).toContain('Rapport de force');
    expect(html).toContain('Devancé');
    expect(html).not.toContain('M1a');
    for (const at of locations)
      expect(existsSync('static' + placeArt(at, theme))).toBe(true);
    for (const rune of ['Orcus', 'Saturne', 'Minerve'] as const)
      expect(portrait(rune, theme)).toMatch(/^\/rapport\/portrait-/);
    const { priests, groups } = forecasts(view, tiles);
    expect(groups[2].some((r) => r.tile.at === 3)).toBe(false);
    expect(groups[0][12].action).toBeUndefined();
    const options = priests.flatMap((p) =>
      forecasts(view, tiles, p.piece).groups[1].map(({ action, impact }) => {
        expect(impact).toEqual(projection(view, action!));
        return action;
      }),
    );
    expect(new Set(options)).toEqual(
      new Set(view.options.filter((a) => a.decision.kind === 'preach')),
    );
    expect(store.getItem(key)).toBe(before);
  },
);

it('TH15 · le Patriarche tient compte du coût et du seuil de la quatrième pose', () => {
  const state = game();
  state.players[0].placements = 3;
  state.players[0].followers = 3;
  const { table } = fixture(state);
  const { view, names } = table.reveal(0)!;
  const tiles = board(view, names, []);
  const chief = forecasts(view, tiles).priests.find((p) => p.chief)!;
  const { groups } = forecasts(view, tiles, chief.piece);
  const port = groups[0][8];
  expect(port.impact).toMatchObject({ paid: 1, followers: 2, force: 2, to: 2 });
  expect(groups[1]).toContain(port);
  expect(table.read()!.view.players[0].followers).toBe(3);
  const next = table.submit(port.action!)!;
  expect(next.view.players[0].followers).toBe(2);
});

it('TH07 · le rideau adopte le thème du siège suivant sans charger sa main', () => {
  const store = memory();
  const table = new Table(() => store);
  table.start(
    config(),
    ['Alix', 'Sam'],
    'demo',
    ['human', 'human'],
    ['rapport', 'rapport-sombre'],
  );
  const initial = table.reveal(0)!;
  expect(initial.theme.id).toBe('rapport');
  const next = table.submit(
    initial.view.options.find((a) => a.decision.kind === 'preach')!,
  )!;
  expect(next.theme.id).toBe('rapport-sombre');
  expect(next.covered).toBe(true);
  expect(next.view.hand).toEqual([]);
  const html = render(PlacementBoard, {
    props: { screen: next, reveal: noop },
  }).body;
  expect(html).toContain('Je suis Sam');
  expect(html).not.toContain('Prêcher');
  expect(table.reveal(1)!.theme.id).toBe('rapport-sombre');
});
