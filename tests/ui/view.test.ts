import { it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { render } from 'svelte/server';
import { fixture } from './fixtures';
import { game, place } from '../engine/fixtures';
import { deal } from '../engine/card-fixtures';
import { board } from '../../src/lib/ui/board';
import { cardInfo, cards, placeArt, locations } from '../../src/lib/ui/library';
import { effects } from '../../src/lib/ui/descriptions';
import Grid from '../../src/lib/ui/layouts/Grid.svelte';
import Board from '../../src/lib/ui/Board.svelte';
import HandSheet from '../../src/lib/ui/HandSheet.svelte';
import PlayerSheet from '../../src/lib/ui/PlayerSheet.svelte';
import PassScreen from '../../src/lib/ui/PassScreen.svelte';
import Card from '../../src/lib/ui/Card.svelte';

it('chaque lieu et chaque exemplaire de carte a une image et un effet imprimé', () => {
  for (const id of [...cards.map((c) => c.id), 'SUP']) {
    const info = cardInfo(id);
    expect(existsSync('static' + info.art)).toBe(true);
    expect(info.text).toBeTruthy();
    const { body } = render(Card, { props: { id } });
    expect(body).toContain(info.art);
    expect(body).toContain(info.text.slice(0, 4));
  }
  for (const at of locations) {
    expect(effects['L' + at]).toBeTruthy();
    expect(existsSync('static' + placeArt(at))).toBe(true);
  }
  expect(cardInfo('M3a').text).not.toEqual(cardInfo('M3b').text);
});
it('UI01 plateau complet et pseudos sur les lieux, main privée et écran neutre', () => {
  const s = game();
  place(s, '1:1:a', 1);
  place(s, '1:P', 1);
  place(s, '0:3:a', 1);
  deal(s, 1, 'I2a');
  deal(s, 0, 'M1a');
  const { table } = fixture(s);
  const screen = table.reveal(0)!;
  const tiles = board(screen.view, screen.names, []);
  expect(tiles).toHaveLength(13);
  expect(tiles[0].people.map((p) => [p.name, p.influence])).toEqual([
    ['Alix', 3],
    ['Sam', 3],
  ]);
  const { body } = render(Board, {
    props: { screen, cover: () => {}, submit: () => {} },
  });
  for (const tile of tiles) expect(body).toContain(placeArt(tile.at));
  expect(body).toContain('Sam influence 3');
  expect(body).toContain('Agrandir le plateau');
  const rival = render(PlayerSheet, { props: { screen, index: 1 } }).body;
  expect(rival).toContain('1 Intrigue');
  expect(rival).not.toContain('Exorcisme');
  const own = render(HandSheet, {
    props: { v: screen.view, ask: () => {} },
  }).body;
  expect(own).toContain('Poser');
  expect(own).not.toContain('Exorcisme');
  const curtain = render(PassScreen, {
    props: { screen: table.cover()!, reveal: () => {} },
  }).body;
  expect(curtain).not.toContain('Poser');
  expect(curtain).not.toContain('Mon thème');
  expect(curtain).not.toContain('Exorcisme');
});
it('UI01 L11 réserve les deux illustrations au décideur', () => {
  const s = game();
  s.stack = [{ kind: 'keep', actor: 0, drawn: s.piles.intrigue.splice(0, 2) }];
  const { table } = fixture(s);
  const v = table.reveal(0)!.view;
  expect(v.drawn.length).toBe(2);
  for (const id of v.drawn)
    expect(JSON.stringify(table.cover())).not.toContain(id);
});

it('la vue d’ensemble repère tous les lieux du joueur sans cacher ses rivaux', () => {
  const s = game();
  place(s, '1:1:a', 1);
  place(s, '1:P', 3);
  place(s, '0:3:a', 3);
  const screen = fixture(s).table.reveal(0)!;
  const tiles = board(screen.view, screen.names, []);
  const { body } = render(Grid, {
    props: {
      tiles,
      screen,
      overview: true,
      track: 1,
      choose: () => {},
    },
  });
  expect(body.match(/class="[^"]*\btracked\b/g)).toHaveLength(2);
  expect(body).toContain('Alix influence 3');
  expect(body).toContain('Sam influence 1');
  expect(body.match(/<button/g)).toHaveLength(13);
});

it('un seuil atteint en cours de tour reste provisoire sur la fiche du rival', () => {
  const s = game();
  s.players[1].crowds = 4;
  const screen = fixture(s).table.reveal(0)!;
  expect(screen.view.outcome).toBeNull();
  const result = render(PlayerSheet, { props: { screen, index: 1 } }).body;
  expect(result).toContain('Seuil provisoire');
  expect(result).toContain('4 Foules');
});
