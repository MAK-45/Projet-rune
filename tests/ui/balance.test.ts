import { existsSync } from 'node:fs';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';
import { fixture, memory } from './fixtures';
import { config, game, place } from '../engine/fixtures';
import { deal } from '../engine/card-fixtures';
import { Table } from '../../src/lib/ui/controller';
import { board, placementChoices, projection } from '../../src/lib/ui/board';
import { standings } from '../../src/lib/ui/layouts/balance';
import { key } from '../../src/lib/ui/storage';
import { locations, placeArt, portrait } from '../../src/lib/ui/library';
import { themes } from '../../src/lib/ui/themes/registry';
import Balance from '../../src/lib/ui/layouts/Balance.svelte';
import Board from '../../src/lib/ui/Board.svelte';
import PlacementBoard from '../../src/lib/ui/PlacementBoard.svelte';

const noop = () => {};
it.each(themes.filter((t) => t.layout === 'balance'))(
  'TH05 · $id distingue les présences des poses possibles et protège les cartes des autres joueurs',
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
    expect(html).not.toContain('Influence prévue');
    expect(html).not.toContain('Prêtres disponibles');
    expect(html).toContain('En tête · 0');
    expect(html).toContain('Libre');
    expect(html).toContain('Prier');
    expect(html).toContain('Ma main');
    expect(html).toContain('Situation des joueurs');
    expect(html.match(/class="rack /g)).toHaveLength(2);
    expect(html).toContain('Patriarche · Fafnir');
    expect(html).toContain('Patriarche · Tiamat');
    const { groups } = standings(view, tiles);
    expect(groups[2]).toEqual([]);
    expect(groups[1]).not.toContain(tiles[12]);
    const options = groups[1].flatMap(({ at }) =>
      placementChoices(view, at).map(({ action, impact }) => {
        expect(impact).toEqual(projection(view, action));
        return action;
      }),
    );
    expect(new Set(options)).toEqual(
      new Set(view.options.filter((a) => a.decision.kind === 'preach')),
    );
    expect(store.getItem(key)).toBe(before);
  },
);

it.each(themes.filter((t) => t.layout === 'balance'))(
  'TH15g · $id garde la prévision et les jetons dans la seule ligne dépliée',
  (theme) => {
    const { table } = fixture(game());
    table.setDeviceTheme(theme.id);
    const screen = table.reveal(0)!;
    const tiles = board(screen.view, screen.names, []);
    function show(selected: 3 | 13) {
      return render(Balance, {
        props: {
          screen,
          tiles,
          selected,
          close: noop,
          choose: noop,
          inspect: noop,
          person: noop,
          open: noop,
          ask: noop,
          submit: noop,
          dock: createRawSnippet(() => ({ render: () => '<div></div>' })),
        },
      }).body;
    }
    const html = show(3);
    const open = html.split('data-at="3"')[1].split('data-at="4"')[0];
    expect(open).toContain('aria-expanded="true"');
    expect(open).toContain('Après la pose');
    expect(open).toContain('Poser');
    expect(open).toContain('Patriarche');
    expect(html.match(/aria-label="Prêtres disponibles"/g)).toHaveLength(1);
    expect(html).toContain('En tête · 0');
    const blocked = show(13);
    expect(blocked).toContain('2 Fidèles sur 7 requis');
    expect(blocked).not.toContain('Prêtres disponibles');
  },
);

it('TH15 · le Patriarche tient compte du coût et du seuil de la quatrième pose', () => {
  const state = game();
  state.players[0].placements = 3;
  state.players[0].followers = 3;
  const { table } = fixture(state);
  const { view, names } = table.reveal(0)!;
  const tiles = board(view, names, []);
  const port = placementChoices(view, 9).find((p) => p.chief)!;
  const { groups } = standings(view, tiles);
  expect(port.impact).toMatchObject({ paid: 1, followers: 2, force: 2, to: 2 });
  expect(groups[1]).toContain(tiles[8]);
  expect(groups[2]).toEqual([]);
  expect(table.read()!.view.players[0].followers).toBe(3);
  const next = table.submit(port.action!)!;
  expect(next.view.players[0].followers).toBe(2);
});

it('TH15g · le classement actuel ignore les poses simulées et respecte la mise des Bas-fonds', () => {
  const state = game();
  state.players[0].followers = 7;
  place(state, '0:1:a', 1);
  place(state, '0:3:a', 6);
  place(state, '1:1:a', 6, 6);
  place(state, '1:3:a', 4);
  const { table } = fixture(state);
  const { view, names } = table.reveal(0)!;
  const tiles = board(view, names, []);
  const { groups } = standings(view, tiles);
  expect(groups[1]).toHaveLength(13);
  expect(groups[2].map((t) => t.at)).toEqual([1]);
  expect(placementChoices(view, 3)[0].impact.lead).toBe(true);
  expect(tiles[2].people).toEqual([]);
  expect(standings(view, tiles).groups[2]).toEqual([tiles[0]]);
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
  expect(html).not.toContain('Prêtres disponibles');
  expect(table.reveal(1)!.theme.id).toBe('rapport-sombre');
});
