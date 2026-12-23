import { vignette } from '../../src/lib/ui/layouts/atlas';
import PlayerSheet from '../../src/lib/ui/PlayerSheet.svelte';
import { cardInfo } from '../../src/lib/ui/library';
import PlacementBoard from '../../src/lib/ui/PlacementBoard.svelte';
import Board from '../../src/lib/ui/Board.svelte';
import { label } from '../../src/lib/ui/decisions';
import PhaseScreen from '../../src/lib/ui/PhaseScreen.svelte';
import ActionReport from '../../src/lib/ui/ActionReport.svelte';
import { render } from 'svelte/server';
import PlaceSheet from '../../src/lib/ui/PlaceSheet.svelte';
import { recaps, reports } from '../../src/lib/ui/resolution';
import { expect, it } from 'vitest';
import type { Place } from '../../src/lib/engine/types';
import { Table, type Screen } from '../../src/lib/ui/controller';
import { setup } from '../engine/ability-fixtures';
import { deal } from '../engine/card-fixtures';
import { config, game, place, grant } from '../engine/fixtures';
import { fixture, memory } from './fixtures';
import { key } from '../../src/lib/ui/storage';
import {
  atAction,
  board,
  placementChoices,
  projection,
} from '../../src/lib/ui/board';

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
  expect(atAction(view.options, 4, '0:2:a')).toBeDefined();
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
  const market = table.submit(
    v.options.find((o) => o.decision.kind === 'pray')!,
  )!;
  expect(market.view.window).toBe('trade');
  expect(reports(market.log, v.revision)).toEqual([]);
  const result = table.submit(
    market.view.options.find((o) => o.decision.kind === 'endTrade')!,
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
  const timeline = reports(after.log, result.view.revision);
  const pages = timeline.filter((p) => !p.phase);
  expect(timeline.slice(-2).map((p) => p.phase?.kind)).toEqual([
    'end',
    'placement',
  ]);
  expect(timeline.at(-1)?.turn).toBe(v.turn + 1);
  const opening = reports(result.log, v.revision);
  expect(opening.map((p) => p.phase?.kind ?? p.title)).toEqual([
    'Bilan du commerce',
    'resolution',
  ]);
  expect(opening[1].phase?.at).toBe(3);
  expect(pages.map((p) => p.notice?.kind)).toEqual(['result']);
  expect(pages[0].at).toBe(3);
  const [recap] = recaps(after.log, v.turn);
  expect(recap).toMatchObject({
    at: 3,
    finished: true,
    score: { winner: 0 },
    notes: [{ seat: 0, text: '+1 Fidèle' }],
  });
  expect(reports(after.log, after.view.revision)).toEqual([]);
  expect(
    reports(result.log, v.revision).filter((p) =>
      p.lines.some((l) => l.includes('passe')),
    ),
  ).toHaveLength(0);
  expect(opening).toHaveLength(2);
  expect(recaps(result.log, v.turn)[0].score?.winner).toBe(0);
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
    force: 2,
    lead: true,
    tied: false,
    followers: 3,
    paid: 0,
    tithe: 0,
  });
  expect(table.read()).toEqual(screen);
  expect(screen.view.players[0].coins).toBe(5);
});

function renderChoice(screen: Screen, at: Place) {
  return render(PlacementBoard, {
    props: {
      screen,
      choice: { at, choose: () => {}, close: () => {}, submit: () => {} },
    },
  }).body;
}

it('TH15c la tuile conserve le plateau et propose les jetons légaux avec leur influence', () => {
  const s = game();
  s.players[0].followers = 3;
  place(s, '1:2:a', 9);
  deal(s, 0, 'M1a');
  const { table } = fixture(s);
  const screen = table.reveal(0)!;
  const choices = placementChoices(screen.view, 9);
  expect(choices.map((c) => c.piece)).toEqual([
    '0:1:a',
    '0:2:a',
    '0:3:a',
    '0:P',
  ]);
  expect(choices[0].impact).toMatchObject({ lead: false, tied: false });
  expect(choices[1].impact).toMatchObject({ lead: true, tied: true });
  expect(choices[2].impact).toMatchObject({ lead: true, tied: false });
  const html = renderChoice(screen, 9);
  expect(html.match(/data-at="/g)).toHaveLength(13);
  expect(html).toContain('Choisissez un prêtre');
  expect(html).toContain('Prêtre 1 · Influence 0 → 1');
  expect(html).toContain('portrait-fafnir');
  expect(html).toContain('Patriarche');
  expect(html).not.toContain('M1a');
  expect(placementChoices(screen.view, 12)).toEqual([]);
  const locked = renderChoice(screen, 12);
  expect(locked).not.toContain('Choisissez un prêtre');
  expect(locked).toContain('3 Fidèles sur 7 requis');
  expect(table.read()).toEqual(screen);
});

it.each([
  { pass: false, paid: 1, force: 2 },
  { pass: true, paid: 0, force: 4 },
])(
  'TH15d la quatrième pose du Patriarche coûte $paid Fidèle avec Sauf-conduit = $pass',
  ({ pass, paid, force }) => {
    const s = game();
    s.players[0].placements = 3;
    s.players[0].followers = 3;
    if (pass) grant(s, 0, 'P2-04');
    const { table } = fixture(s);
    const screen = table.reveal(0)!;
    const chief = placementChoices(screen.view, 8).find((c) => c.chief)!;
    expect(chief.impact).toMatchObject({
      from: 0,
      to: force,
      paid,
      force,
      followers: 3 - paid,
    });
    const html = renderChoice(screen, 8);
    expect(html).toContain(pass ? 'gratuite' : '−1 Fidèle');
    expect(html).not.toContain('<dialog');
    expect(table.read()).toEqual(screen);
    const next = table.submit(chief.action)!;
    expect(next.view.players[0].followers).toBe(3 - paid);
    expect(next.log.at(-1)?.influence).toEqual({ before: 0, after: force });
  },
);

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
  expect(sheet(3)).toContain('Prêtre 2');
});

it.each(['cite'])('Résumé illustré du coup sans carte privée · %s', (theme) => {
  const state = game();
  deal(state, 0, 'M1a');
  const { table } = fixture(state);
  table.setDeviceTheme(theme);
  const { view } = table.reveal(0)!;
  const screen = table.submit(atAction(view.options, 3, '0:2:a')!)!;
  const entry = screen.log.at(-1)!;
  expect(entry.influence).toEqual({ before: 0, after: 2 });
  expect(entry.resources?.reserve).toEqual({ values: [1, 3], patriarch: 2 });
  const [page] = reports(
    [
      {
        ...entry,
        actor: 0,
        opponent: 'Alix',
        resources: {
          followers: 2,
          coins: 3,
          crowds: 0,
          cards: 1,
          reserve: entry.resources?.reserve,
        },
      },
    ],
    view.revision,
  );
  const props = { screen, theme: screen.theme, page, next: () => {} };
  const html = render(ActionReport, { props }).body;
  expect(html).toContain(
    theme === 'registre' ? vignette(3) : '/' + theme + '/lieu-3.webp',
  );
  expect(html).toContain('Influence sur ce lieu');
  expect(html).toContain('Après le coup');
  expect(html).toContain('Effet du lieu');
  expect(html).not.toContain('M1a');
  const noPlace = render(ActionReport, {
    props: {
      ...props,
      page: {
        ...page,
        at: undefined,
        influence: undefined,
        lines: ['Alix prie.'],
      },
    },
  }).body;
  expect(noPlace).toContain('portrait-');
  expect(noPlace).not.toContain('Effet du lieu');
});

it('Les poses successives restent dans la même phase de placement', () => {
  const { table } = fixture(game());
  const screen = table.reveal(0)!;
  expect(screen.phase).toMatchObject({ kind: 'placement', actor: 0 });
  const next = table.submit(atAction(screen.view.options, 3, '0:2:a')!)!;
  const pages = reports(next.log, screen.view.revision);
  expect(pages).toHaveLength(1);
  expect(pages[0].phase).toBeUndefined();
  expect(pages[0].placement).toEqual({
    actor: 0,
    at: 3,
    piece: '0:2:a',
    influence: { before: 0, after: 2 },
  });
  expect(next.phase).toMatchObject({ kind: 'placement', actor: 1 });
});

it('Les phases sans lieu restent visibles et attendent OK avant le nouveau tour', () => {
  const state = game();
  state.players.forEach((p) => (p.coins = 0));
  state.stack = [{ kind: 'intention', queue: [0] }];
  const { table } = fixture(state);
  const { view } = table.reveal(0)!;
  const market = table.submit(
    view.options.find((o) => o.decision.kind === 'pray')!,
  )!;
  expect(market.view.window).toBe('trade');
  expect(reports(market.log, view.revision)).toEqual([]);
  const next = table.submit(
    market.view.options.find((o) => o.decision.kind === 'endTrade')!,
  )!;
  const notices = reports(next.log, view.revision).flatMap((p) =>
    p.phase ? [p.phase] : [],
  );
  expect(notices.map((p) => p.kind)).toEqual([
    'resolution',
    'end',
    'placement',
  ]);
  for (const phase of notices) {
    const body = render(PhaseScreen, {
      props: { phase, names: next.names, next: () => {} },
    }).body;
    expect(body).toContain('OK');
    expect(body).toContain('Tour ' + phase.turn);
    if (phase.kind === 'resolution')
      expect(body).toContain('Aucun lieu à disputer');
  }
});

it.each(['cite'])(
  'Ronde · tous les choix légaux sans bandeau sur %s',
  (theme) => {
    const state = setup('Poseidon');
    place(state, '2:1:a');
    state.players[0].followers = 4;
    deal(state, 0, 'I6a', 'I4a', 'M1a');
    const { table } = fixture(state);
    table.setDeviceTheme(theme);
    const screen = table.reveal(0)!;
    const { view } = screen;
    const html = render(Board, {
      props: { screen, submit: () => {}, cover: () => {} },
    }).body;
    expect(html).toContain('À vous de jouer');
    expect(html.match(/data-at=/g)).toHaveLength(13);
    for (const family of ['Carte Miracle', 'Carte Intrigue', 'Pouvoir divin'])
      expect(html).toContain(family);
    expect(html.indexOf('data-at="6"')).toBeLessThan(
      html.indexOf('À vous de jouer'),
    );
    expect(html.indexOf('À vous de jouer')).toBeLessThan(
      html.indexOf('data-at="7"'),
    );
    expect(html).toContain('Passer mon tour sur ce lieu');
    expect(html).not.toContain('class="dock');
    expect(view.options.map((a) => a.decision.kind)).toEqual(
      expect.arrayContaining(['play', 'ability', 'pass']),
    );
    for (const action of view.options)
      if (action.decision.kind !== 'pass')
        expect(html).toContain(label(view, action));
  },
);

it.each(['cite'])('Académie après la prière adverse · %s', (theme) => {
  const state = game();
  state.players[0].followers = 3;
  state.players[1].coins = 0;
  const { table } = fixture(state);
  table.setDeviceTheme(theme);
  const first = table.reveal(0)!;
  table.submit(atAction(first.view.options, 1, '0:1:a')!);
  const other = table.reveal(1)!;
  const market = table.submit(
    other.view.options.find((a) => a.decision.kind === 'pray')!,
  )!;
  table.submit(
    market.view.options.find((a) => a.decision.kind === 'endTrade')!,
  );
  let screen = table.reveal(0)!;
  const sheet = () =>
    render(PlaceSheet, {
      props: {
        screen,
        tile: board(screen.view, screen.names, [])[7],
        ask: () => {},
      },
    }).body;
  expect(sheet()).toContain('Prêtre 2');
  for (const piece of ['0:2:a', '0:3:a'])
    screen = table.submit(atAction(screen.view.options, 8, piece)!)!;
  expect(sheet()).toContain('3 − 1 = 2 Fidèles');
  const fourth = atAction(screen.view.options, 8, '0:P')!;
  expect(projection(screen.view, fourth)).toMatchObject({
    paid: 1,
    followers: 2,
  });
  expect(screen.view.players[0].followers).toBe(3);
  expect(table.submit(fourth)!.view.players[0].followers).toBe(2);
  expect(atAction(screen.view.options, 4, '0:P')).toBeDefined();
});
it.each(['', 'P1-08', 'P2-04'])(
  'Académie · seuil, coût et exception %s',
  (id) => {
    const state = game();
    if (id) grant(state, 0, id);
    state.players[0].placements = id === 'P2-04' ? 3 : 0;
    state.players[0].followers = id === 'P2-04' ? 3 : 2;
    const { table } = fixture(state);
    const screen = table.reveal(0)!;
    const html = render(PlaceSheet, {
      props: {
        screen,
        tile: board(screen.view, screen.names, [])[7],
        ask: () => {},
      },
    }).body;
    if (id) expect(html).toContain('Prêtre 2');
    else {
      expect(html).toContain('Pose gratuite');
      expect(html).toContain('2 Fidèles sur 3 requis');
      expect(html).not.toContain('après paiement');
    }
  },
);

it('TH15a · une seule pose signalée parmi des Prêtres identiques, puis la transmission publique', () => {
  const state = game();
  place(state, '0:2:b', 3);
  place(state, '1:2:a', 3);
  deal(state, 0, 'M1a');
  deal(state, 1, 'I2a');
  const { table } = fixture(state);
  const { view } = table.reveal(0)!;
  const screen = table.submit(atAction(view.options, 3, '0:2:a')!)!;
  const [page] = reports(screen.log, view.revision);
  const placement = page.placement!;
  expect(placement).toMatchObject({
    piece: '0:2:a',
    influence: { before: 2, after: 4 },
  });
  const html = render(PlacementBoard, {
    props: { screen, review: { placement, page, next: () => {} } },
  }).body;
  expect(html.match(/data-at="/g)).toHaveLength(13);
  expect(html.match(/class="disc placed/g)).toHaveLength(1);
  expect(html).toContain('Dernière pose');
  expect(html).toContain('Prêtre 2 posé');
  expect(html).toContain('portrait-fafnir');
  expect(html).toContain('OK');
  expect(html).not.toMatch(/M1a|I2a|Je suis|Ma main/);
  const handoff = render(PlacementBoard, {
    props: { screen, reveal: () => {} },
  }).body;
  expect(handoff).toContain('Je suis Sam');
  expect(handoff).toContain('Main masquée');
  expect(handoff).not.toMatch(/M1a|I2a|Dernière pose|disc placed/);
});

it('TH15b · le Patriarche et le coût de la quatrième pose restent visibles sur le plateau', () => {
  const state = game();
  state.players[0].placements = 3;
  const { table } = fixture(state);
  const { view } = table.reveal(0)!;
  const screen = table.submit(atAction(view.options, 2, '0:P')!)!;
  const pages = reports(screen.log, view.revision);
  expect(pages).toHaveLength(1);
  const [page] = pages;
  const placement = page.placement!;
  expect(placement.piece).toBe('0:P');
  const html = render(PlacementBoard, {
    props: { screen, review: { placement, page, next: () => {} } },
  }).body;
  expect(html).toContain('Patriarche posé');
  expect(html).toContain('Alix · -1 Fidèle');
  expect(html).toContain('disc placed');
  expect(reports(screen.log, screen.view.revision)).toEqual([]);
});

it('Placement solo · plateau directement jouable au démarrage et à la reprise', () => {
  const store = memory();
  const table = new Table(() => store);
  table.start(config(), ['Alix', 'IA 2'], 'solo', ['human', 'easy']);
  for (const screen of [table.read()!, new Table(() => store).load()!]) {
    expect(screen.covered).toBe(false);
    expect(screen.view.window).toBe('intention');
    expect(screen.view.options.some((a) => a.decision.kind === 'pray')).toBe(
      true,
    );
  }
  expect(table.cover()!.covered).toBe(true);
});

it('Placement · les cartes sont visibles seulement dans la fiche du joueur actif', () => {
  const state = game();
  deal(state, 0, 'M1a');
  deal(state, 1, 'I2a');
  const { table } = fixture(state);
  const screen = table.reveal(0)!;
  const profile = (index: number) =>
    render(PlayerSheet, { props: { screen, index } }).body;
  expect(profile(0)).toContain(cardInfo('M1a').art);
  expect(profile(1)).not.toContain(cardInfo('I2a').art);
  expect(profile(1)).not.toContain(cardInfo('M1a').art);
  expect(table.cover()!.view.hand).toEqual([]);
});
