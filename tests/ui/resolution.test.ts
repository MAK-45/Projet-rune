import { existsSync } from 'node:fs';
import { render } from 'svelte/server';
import { it, expect } from 'vitest';
import {
  engine,
  eventsFor,
  type Decision,
  type GameState,
} from '../../src/lib/engine';
import { round, deal } from '../engine/card-fixtures';
import { place, grant, game } from '../engine/fixtures';
import { fixture } from './fixtures';
import { board } from '../../src/lib/ui/board';
import { record } from '../../src/lib/ui/log';
import {
  recaps,
  reports,
  verdict,
  notesBySeat,
} from '../../src/lib/ui/resolution';
import type { Entry } from '../../src/lib/ui/storage';
import { themes, themeFor } from '../../src/lib/ui/themes/registry';
import { locations, placeArt, portrait } from '../../src/lib/ui/library';
import Board from '../../src/lib/ui/Board.svelte';
import PhaseScreen from '../../src/lib/ui/PhaseScreen.svelte';
import PlaceRecap from '../../src/lib/ui/PlaceRecap.svelte';
import PlaceSheet from '../../src/lib/ui/PlaceSheet.svelte';
import Grid from '../../src/lib/ui/layouts/Grid.svelte';
import List from '../../src/lib/ui/layouts/List.svelte';
import GalleryTiles from '../../src/lib/ui/layouts/GalleryTiles.svelte';

const names = ['Alix', 'Sam'];
const noop = () => {};
function play(initial: GameState, ...decisions: Decision[]) {
  const log: Entry[] = [];
  let state = initial;
  for (const decision of decisions) {
    const { actor, revision } = engine.getLegalActions(state)[0];
    const next = engine.transition(state, { actor, revision, decision });
    log.push(record(state, next.state, next.events, names).entry);
    state = next.state;
  }
  return { state, log, place: recaps(log, initial.turn)[0] };
}
const pass = { kind: 'pass' } as const;
const take = { kind: 'takeEffect', at: 6 } as const;

it('TH05 · la galerie illustre chaque lieu et les trois portraits fournis', () => {
  const theme = themeFor('cite');
  for (const path of [
    ...locations.map((at) => placeArt(at, theme)),
    ...(['Orcus', 'Minerve', 'Saturne'] as const).map((r) =>
      portrait(r, theme),
    ),
  ]) {
    expect(path).toMatch(/^\/cite\//);
    expect(existsSync('static' + path)).toBe(true);
  }
  expect(portrait('Mercure', theme)).toBe(portrait('Mercure'));
  const { table } = fixture(game());
  const first = table.reveal(0)!;
  const screen = table.setSeatTheme('cite')!;
  expect(screen.view).toEqual(first.view);
  const html = render(Board, {
    props: { screen, submit: noop, cover: noop },
  }).body;
  expect(html.match(/data-at=/g)).toHaveLength(13);
  expect(html.match(/aria-label="\d+ [^"]*? accessible /g)).toHaveLength(6);
  expect(html).toContain('Ma main');
  expect(html).toContain('Prier');
});

it('R04 · égalité, effet et Aumône réels, une ligne par bénéficiaire et aucune fenêtre par action', () => {
  const s = round();
  place(s, '1:1:a');
  const result = play(s, pass, pass, take);
  expect(result.place.finished).toBe(true);
  expect(verdict(result.place.score!)).toContain('Égalité');
  expect(result.place.score?.standings).toEqual([
    { seat: 0, influence: 1, power: 20 },
    { seat: 1, influence: 1, power: 16 },
  ]);
  expect(notesBySeat(result.place)).toEqual([
    [0, ['+6 pièces']],
    [1, ['Aumône +2 pièces']],
  ]);
  expect(reports(result.log, 0)).toEqual([]);
  expect(recaps(result.log, 2)).toEqual([]);
  expect(result.place.entries.flatMap((e) => e.lines).join(' ')).toContain(
    'Sam passe',
  );
});

it.each([true, false])(
  'R04 · Communauté, acceptation %s, sans double gain',
  (accept) => {
    const s = round();
    place(s, '1:1:a');
    grant(s, 1, 'P3-06');
    const result = play(
      s,
      pass,
      pass,
      take,
      accept ? take : { kind: 'declineEffect' },
    );
    expect(notesBySeat(result.place)).toEqual([
      [0, ['+6 pièces']],
      [
        1,
        accept
          ? ['Communauté', '+6 pièces']
          : ['Décline la Communauté', 'Aumône +2 pièces'],
      ],
    ]);
  },
);

it('R04 · la mise prime sur le Calice même si le porteur disparaît au nettoyage', () => {
  const s = round();
  s.contest!.invert = true;
  place(s, '1:3:a', 6, 6);
  const result = play(s, pass, pass, take);
  expect(result.place.score).toMatchObject({ winner: 1, priority: 'stake' });
  expect(result.state.pieces['1:3:a'].zone.kind).toBe('ready');
  expect(verdict(result.place.score!)).toBe('Mise prioritaire');
});
it('R04 · le Calice inverse aussi le départage de PD', () => {
  const s = round();
  place(s, '1:1:a');
  s.contest!.invert = true;
  const { place: recap } = play(s, pass, pass);
  expect(recap.score?.winner).toBe(1);
  expect(verdict(recap.score!)).toContain('PD la plus faible');
});

it('R04 · Inquisition et Prise de contrôle, le bilan survit au nettoyage immédiat', () => {
  const s = round();
  deal(s, 0, 'I10a');
  deal(s, 1, 'I11a', 'M1a');
  const result = play(
    s,
    { kind: 'play', card: 'I10a' },
    { kind: 'play', card: 'I11a' },
  );
  expect(result.place.score).toEqual({
    winner: 1,
    blocked: true,
    priority: 'control',
    standings: [],
  });
  expect(result.place.notes.some((n) => n.kind === 'alms')).toBe(false);
  expect(result.place.finished).toBe(true);
  expect(JSON.stringify(result.log)).not.toContain('M1a');
  const screen = fixture(result.state).table.read()!;
  const html = render(PlaceRecap, {
    props: { screen, place: result.place },
  }).body;
  expect(html).toContain('Inquisition');
  expect(html).toContain('Prise de contrôle');
  expect(html).not.toContain('M1a');
});

it('R04 · les événements publics possèdent une copie indépendante du décompte', () => {
  const s = round();
  s.stack.pop();
  s.stack.push({ kind: 'round', queue: [1] });
  const { events } = engine.transition(s, {
    actor: 1,
    revision: s.revision,
    decision: pass,
  });
  const score = eventsFor(events, null).find((e) => e.score)!.score!;
  score.standings.length = 0;
  expect(events.find((e) => e.score)!.score!.standings).toHaveLength(1);
});

it('TH12 · les vignettes du bilan conservent le thème de la fenêtre lors d’une transmission', () => {
  const { state, log } = play(round(), pass, pass, take);
  const screen = {
    ...fixture(state).table.read()!,
    theme: themeFor('registre'),
    log,
  };
  const html = render(PhaseScreen, {
    props: {
      phase: { kind: 'end', turn: 1 },
      theme: themeFor('cite'),
      screen,
      names,
      next: noop,
    },
  }).body;
  expect(html).toContain('/cite/lieu-6.webp');
  expect(html).not.toContain('var(--atlas)');
  expect(html).toContain('+6 pièces');
});

it('C02 · la mise reste au bilan des Bas-fonds, le Forum reçoit sa propre ronde', () => {
  const s = round();
  s.contest!.at = 2;
  s.stack[0] = { kind: 'scan', next: 3 };
  place(s, '0:1:a', 2);
  const result = play(
    s,
    pass,
    pass,
    { kind: 'takeEffect', at: 2 },
    { kind: 'pick', choice: { field: 'piece', value: '0:1:a' } },
    { kind: 'pick', choice: { field: 'place', value: 4 } },
    pass,
    pass,
  );
  const [origin, destination] = recaps(result.log, 1);
  expect(origin.at).toBe(2);
  expect(origin.finished).toBe(true);
  expect(notesBySeat(origin)).toEqual([[0, ['Mise · Forum', '-4 pièces']]]);
  expect(destination.at).toBe(4);
  expect(destination.score?.priority).toBe('stake');
  expect(destination.notes).toEqual([]);
});

it.each(themes)(
  'TH06 · $id relie le lieu résolu à son bilan et protège les mains',
  (theme) => {
    const s = round();
    place(s, '1:3:a', 9);
    deal(s, 1, 'M1a');
    const { state, log } = play(s, pass, pass, take);
    const screen = { ...fixture(state).table.read()!, theme, log };
    const tiles = board(screen.view, names, [6, 9], log);
    const tile = tiles[5];
    expect(tile.champion?.name).toBe('Alix');
    expect(tiles[8].champion).toBeUndefined();
    const component =
      theme.layout === 'list'
        ? List
        : theme.layout === 'gallery'
          ? GalleryTiles
          : Grid;
    const html = render(component, {
      props: { tiles, screen, choose: noop },
    }).body;
    expect(html).toContain('Alix remporte le lieu');
    const sheet = render(PlaceSheet, { props: { tile, screen } }).body;
    expect(sheet).toContain('+6 pièces');
    expect(html + sheet).not.toContain('M1a');
  },
);

it.each(themes)(
  'Présences · $id affiche le nom, les deux forces et la mise du bon Prêtre',
  (theme) => {
    const state = round();
    place(state, '0:2:a', 6, 6);
    const screen = { ...fixture(state).table.read()!, theme };
    const tiles = board(screen.view, names, [6]);
    const p = tiles[5].people[0];
    expect(p.parts.map((part) => [part.force, part.stake])).toEqual([
      [2, 6],
      [1, 0],
    ]);
    const component =
      theme.layout === 'list'
        ? List
        : theme.layout === 'gallery'
          ? GalleryTiles
          : Grid;
    const html = render(component, {
      props: { tiles, screen, choose: noop },
    }).body;
    expect(html).toContain('Alix influence 3');
    expect(html).toContain('Mise des Bas-fonds de 6 pièces');
    expect(html.replace(/<[^>]*>/g, '')).toContain('+1');
  },
);
