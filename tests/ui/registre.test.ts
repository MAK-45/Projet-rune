import { it, expect } from 'vitest';
import { render } from 'svelte/server';
import { fixture, memory } from './fixtures';
import { config, game, place } from '../engine/fixtures';
import { deal } from '../engine/card-fixtures';
import { Table } from '../../src/lib/ui/controller';
import { configure, seats } from '../../src/lib/ui/setup';
import { board, atAction } from '../../src/lib/ui/board';
import { key } from '../../src/lib/ui/storage';
import { placeArt, locations } from '../../src/lib/ui/library';
import { themeFor } from '../../src/lib/ui/themes/registry';
import Board from '../../src/lib/ui/Board.svelte';
import List from '../../src/lib/ui/layouts/List.svelte';
import Grid from '../../src/lib/ui/layouts/Grid.svelte';
import ThemePicker from '../../src/lib/ui/ThemePicker.svelte';
import Moment from '../../src/lib/ui/Moment.svelte';
const noop = () => {};

it('TH01 aperçu du Port public et choix persistant sans créer de partie', () => {
  const store = memory();
  const table = new Table(() => store);
  const preview = render(ThemePicker, {
    props: { current: table.deviceTheme().id, cancel: noop, apply: noop },
  }).body;
  expect(preview).toContain('Registre de la cité');
  expect(preview).toContain('Tablettes d’obsidienne');
  expect(table.deviceTheme().id).toBe('obsidienne');
  table.setDeviceTheme('registre');
  expect(new Table(() => store).deviceTheme().id).toBe('registre');
  expect(store.getItem(key)).toBeNull();
});
it('TH02 les thèmes suivent les joueurs et les IA ne reçoivent pas de préférence', () => {
  const rows = seats(3);
  rows[0].theme = 'registre';
  rows[1].theme = 'registre';
  rows[1].role = 'expert';
  rows.reverse();
  const { config, names, roles, choices } = configure(rows, '1', () => 1);
  expect(choices).toEqual([null, null, 'registre']);
  const store = memory();
  new Table(() => store).start(config, names, 'abc', roles, choices);
  expect(store.getItem('rune.ui.v1.local.abc.2')).toBe('registre');
  expect(store.getItem('rune.ui.v1.local.abc.1')).toBeNull();
  expect(store.getItem(key)).not.toContain('registre');
});
it('TH05 carte et registre montrent les treize lieux, les mêmes cibles et les forces du Port', () => {
  const s = game();
  s.players[0].followers = 3;
  place(s, '1:1:a', 9);
  deal(s, 1, 'I2a');
  const { table, store } = fixture(s);
  const before = store.getItem(key);
  const first = table.reveal(0)!;
  const screen = table.setSeatTheme('registre')!;
  expect(screen.view).toEqual(first.view);
  const tiles = board(screen.view, screen.names, []);
  const props = {
    screen,
    tiles,
    piece: '0:2:a',
    selected: 9 as const,
    choose: noop,
  };
  const map = render(Grid, { props }).body;
  const list = render(List, { props }).body;
  const targets = (body: string) =>
    Array.from(
      body.matchAll(/aria-label="(\d+) [^"]*? (accessible|indisponible)/g),
      (m) => m[1] + m[2],
    );
  expect(targets(map)).toHaveLength(13);
  expect(targets(list)).toEqual(targets(map));
  expect(list).toContain('Vous 0 → 2');
  for (const body of [map, list]) {
    for (const at of locations)
      expect(body).toContain(placeArt(at, screen.theme));
    expect(body).toContain('Sam influence 1');
    expect(body).not.toContain('I2a');
  }
  for (const ledger of [false, true]) {
    const body = render(Board, {
      props: { screen, cover: noop, submit: noop, ledger },
    }).body;
    expect(body).toContain('Vue d’ensemble');
    expect(body).toContain(ledger ? 'Carte des 13 lieux' : 'Registre');
  }
  expect(store.getItem(key)).toBe(before);
});
it('TH07–09 le rideau et le changement de thème ne modifient ni la main ni la révision', () => {
  const { table, store } = fixture(game());
  table.setDeviceTheme('registre');
  table.setSeatTheme('obsidienne');
  expect(table.read()!.theme.id).toBe('registre');
  const initial = table.reveal(0)!;
  expect(initial.theme.id).toBe('obsidienne');
  const move = atAction(initial.view.options, 3, '0:2:a')!;
  const next = table.submit(move)!;
  expect(next.covered).toBe(true);
  expect(next.view.hand).toEqual([]);
  expect(next.theme.id).toBe('registre');
  const cue = next.log.at(-1)!.cues[0];
  expect(render(Moment, { props: { cue, skip: noop } }).body).toContain(
    'Passer l’animation',
  );
  table.setSeatTheme('obsidienne');
  expect(table.reveal(1)!.theme.id).toBe('obsidienne');
  expect(table.setSeatTheme(null)!.theme.id).toBe('registre');
  store.setItem('rune.ui.v1.local.demo.1', 'inconnu');
  const resumed = new Table(() => store).load()!;
  expect(resumed.view.revision).toBe(next.view.revision);
  expect(resumed.theme.id).toBe('registre');
  expect(resumed.covered).toBe(true);
});
it('TH09 le choix reste en mémoire sans stockage local', () => {
  const table = new Table(() => {
    throw new Error('privé');
  });
  table.setDeviceTheme('registre');
  table.start(config(), ['Alix', 'Sam'], 'memoire');
  expect(table.read()!.theme).toBe(themeFor('registre'));
  table.reveal(0);
  expect(table.setSeatTheme('obsidienne')!.theme.id).toBe('obsidienne');
  expect(table.setSeatTheme(null)!.theme.id).toBe('registre');
  expect(table.warning).toContain('Stockage indisponible');
});
