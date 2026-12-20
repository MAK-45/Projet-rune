import { it, expect } from 'vitest';
import { render } from 'svelte/server';
import { fixture, memory } from './fixtures';
import { config, game, place } from '../engine/fixtures';
import { deal } from '../engine/card-fixtures';
import { Table } from '../../src/lib/ui/controller';
import { configure, seats } from '../../src/lib/ui/setup';
import { board, atAction } from '../../src/lib/ui/board';
import { key } from '../../src/lib/ui/storage';
import { locations } from '../../src/lib/ui/library';
import { themeFor } from '../../src/lib/ui/themes/registry';
import PlaceSheet from '../../src/lib/ui/PlaceSheet.svelte';
import Board from '../../src/lib/ui/Board.svelte';
import List from '../../src/lib/ui/layouts/List.svelte';
import Atlas from '../../src/lib/ui/layouts/Atlas.svelte';
import { sites } from '../../src/lib/ui/layouts/atlas';
import { createGame } from '../../src/lib/engine';
import Dispatch from '../../src/lib/ui/layouts/Dispatch.svelte';
import ThemePicker from '../../src/lib/ui/ThemePicker.svelte';
import Moment from '../../src/lib/ui/Moment.svelte';
const noop = () => {};

it('TH01 illustrations des thèmes et choix persistant sans créer de partie', () => {
  const store = memory();
  const table = new Table(() => store);
  const preview = render(ThemePicker, {
    props: { current: table.deviceTheme().id, cancel: noop, apply: noop },
  }).body;
  expect(preview.match(/<img /g)).toHaveLength(3);
  expect(preview).toContain('/cite/lieu-4.webp');
  expect(preview).toContain('/obsidienne/city.webp');
  expect(preview).toContain('cite.webp');
  expect(preview).not.toMatch(/Le Port|Tiamat|Mars|Vous 2/);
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
    selected: 9 as const,
    choose: noop,
  };
  const map = render(Atlas, { props }).body;
  const list = render(List, { props }).body;
  const targets = (body: string) =>
    Array.from(
      body.matchAll(/aria-label="(\d+) [^"]*? (accessible|indisponible)/g),
      (m) => m[1] + m[2],
    );
  expect(targets(map)).toHaveLength(13);
  expect(targets(list)).toEqual(targets(map));
  expect(list).not.toContain('Vous 0 → 2');
  const sheet = render(PlaceSheet, {
    props: { screen, tile: tiles[8], ask: noop },
  }).body;
  expect(sheet).toContain('Influence 0 → 2');
  for (const body of [map, list]) {
    for (const at of locations) expect(body).toContain('data-at="' + at + '"');
    expect(body).toContain('Sam influence 1');
    expect(body).not.toContain('I2a');
  }
  {
    const body = render(Board, {
      props: { screen, cover: noop, submit: noop },
    }).body;
    expect(body).not.toContain('Aller aux lieux');
    expect(body).not.toContain('Plan des treize lieux');
    expect(body).toContain('Registre des lieux');
    expect(body).not.toContain('class="board ');
    expect(body).toContain('Repérer Sam');
    expect(body).not.toContain('Agrandir le plateau');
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
  expect(
    render(Dispatch, { props: { cue, screen: next, skip: noop } }).body,
  ).toContain('stampInk');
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
it('les 13 repères restent distincts sur la plus petite planche dans un panneau mobile', () => {
  const width = 274,
    height = 380;
  for (const at of locations) {
    const [x, y] = sites[at];
    expect(Math.min(x, 100 - x)).toBeGreaterThanOrEqual(15);
    expect((Math.min(y, 100 - y) * height) / 100).toBeGreaterThanOrEqual(24);
    for (const other of locations.filter((n) => n < at)) {
      const [u, v] = sites[other];
      expect(
        (Math.abs(u - x) * width) / 100 >= width * 0.3 + 8 ||
          (Math.abs(v - y) * height) / 100 >= 56,
      ).toBe(true);
    }
  }
});
it('le Forum garde les cinq forces visibles pendant le repérage', () => {
  const state = createGame(
    config(['Mercure', 'Mars', 'Fortuna', 'Minerve', 'Saturne']),
  );
  for (const i of [0, 1, 2, 3, 4] as const) place(state, `${i}:1:a`, 4);
  const { table } = fixture(state);
  const screen = table.setSeatTheme('registre')!;
  const tiles = board(screen.view, screen.names, []);
  const { body } = render(Atlas, {
    props: { tiles, screen, overview: true, track: 2 },
  });
  expect(tiles[3].people).toHaveLength(5);
  expect(body).toContain('highlight');
  for (const name of screen.names) expect(body).toContain(name + ' influence ');
});

it.each(['obsidienne', 'registre'])(
  'Bandeaux et pose depuis le lieu uniquement · %s',
  (theme) => {
    const { table } = fixture(game());
    table.reveal(0);
    const screen = table.setSeatTheme(theme)!;
    const body = render(Board, {
      props: { screen, cover: noop, submit: noop },
    }).body;
    const rail = body.split('<aside')[1].split('</aside>')[0];
    expect(rail).toContain('Sam');
    expect(rail).not.toContain('Alix');
    expect(rail).toContain('Cartes');
    const dock = body.split('class="dock')[1];
    expect(dock).toContain('Alix');
    expect(dock).toContain('Main');
    for (const part of [rail, dock])
      for (const label of ['Prêtres', 'Fidèles', 'Foules', 'Pièces'])
        expect(part).toContain(label);
    expect(dock).not.toContain('aria-label="Prêtre de force');
    expect(dock).toContain('Touchez un lieu');
  },
);
