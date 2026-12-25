import { reserve } from '../../src/lib/ui/priests';
import { roundTerms } from '../../src/lib/ui/roundTerms';
import { abilities } from '../../src/lib/ui/descriptions';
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
import { board, roundPreview } from '../../src/lib/ui/board';
import { record } from '../../src/lib/ui/log';
import {
  recaps,
  roundSteps,
  reports,
  verdict,
  notesBySeat,
} from '../../src/lib/ui/resolution';
import type { Entry } from '../../src/lib/ui/storage';
import { themes, themeFor } from '../../src/lib/ui/themes/registry';
import { data, locations, placeArt, portrait } from '../../src/lib/ui/library';
import { setup, ability, pick } from '../engine/ability-fixtures';
import { playerBalances } from '../../src/lib/ui/balances';
import ResolutionReport from '../../src/lib/ui/ResolutionReport.svelte';
import TurnBar from '../../src/lib/ui/TurnBar.svelte';
import Board from '../../src/lib/ui/Board.svelte';
import PhaseScreen from '../../src/lib/ui/PhaseScreen.svelte';
import PlaceRecap from '../../src/lib/ui/PlaceRecap.svelte';
import PlaceSheet from '../../src/lib/ui/PlaceSheet.svelte';
import Grid from '../../src/lib/ui/layouts/Grid.svelte';
import List from '../../src/lib/ui/layouts/List.svelte';
import BalanceTiles from '../../src/lib/ui/layouts/BalanceTiles.svelte';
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
  expect(html).not.toContain('Afficher ma main');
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
  expect(reports(result.log, 0).map((p) => p.notice?.kind)).toEqual(['result']);
  const rows = playerBalances(result.place.entries);
  expect(rows[0].find((r) => r.key === 'coins')).toMatchObject({
    value: 11,
    gain: 6,
    loss: 0,
  });
  expect(rows[1].find((r) => r.key === 'coins')).toMatchObject({
    value: 7,
    gain: 2,
    loss: 0,
  });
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
  const notices = reports(result.log, 0).map((page) => page.notice);
  expect(notices.map((notice) => notice?.kind)).toEqual([
    'card',
    'card',
    'result',
  ]);
  expect(
    notices.slice(0, 2).map((n) => n?.kind === 'card' && n.entry.card),
  ).toEqual(['I10a', 'I11a']);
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
          : theme.layout === 'balance'
            ? BalanceTiles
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
          : theme.layout === 'balance'
            ? BalanceTiles
            : Grid;
    const html = render(component, {
      props: { tiles, screen, choose: noop },
    }).body;
    expect(html).toContain('Alix influence 3');
    expect(html).toContain('Mise des Bas-fonds de 6 pièces');
    expect(html.replace(/<[^>]*>/g, '')).toContain('+1');
  },
);

it.each(themes)(
  'TH14 · $id suit la ronde, explique le pouvoir puis affiche les quatre fiches',
  (theme) => {
    const state = setup('Fortuna');
    deal(state, 2, 'M1a');
    const { table } = fixture(state);
    table.setDeviceTheme(theme.id);
    const show = (actor: 0 | 1 | 2 | 3) => {
      const screen = table.reveal(actor)!;
      return render(Board, { props: { screen, submit: noop, cover: noop } })
        .body;
    };
    const submit = (kind: string) => {
      const action = table
        .read()!
        .view.options.find((o) => o.decision.kind === kind)!;
      return table.submit(action)!;
    };
    const first = show(0);
    expect(first).not.toContain('Avant vous');
    const afterAbility = submit('ability');
    const secret = afterAbility.log;
    const [page] = reports(secret, 0);
    expect(page.notice?.kind).toBe('ability');
    const renderNotice = (screen: typeof afterAbility, report: typeof page) =>
      render(ResolutionReport, {
        props: { notice: report.notice!, theme, screen, next: noop },
      }).body;
    const popup = renderNotice(afterAbility, page);
    expect(popup).toContain('Voie de la loyauté');
    expect(popup).toContain('Piocher 3 Miracles');
    expect(popup).toContain('-2 Fidèles, +3 cartes');
    const second = show(1);
    for (const html of [first, popup, second]) {
      expect(html).toContain('Coût');
      expect(html).toContain('Bénéfice');
      expect(html).toContain('−2 Fidèles');
      expect(html).toContain('+3 Miracles');
    }
    expect(second).toContain('Avant vous');
    expect(second).toContain('Voie de la loyauté');
    expect(second).not.toContain('> passe');
    submit('pass');
    const third = show(2);
    expect(third.indexOf('Voie de la loyauté')).toBeLessThan(
      third.indexOf('> passe'),
    );
    submit('pass');
    const fourth = show(3);
    expect(fourth.match(/> passe/g)).toHaveLength(2);
    submit('pass');
    const scored = show(1);
    expect(scored).toContain('Décisions de la ronde');
    expect(scored).toContain('Voie de la loyauté');
    expect(scored).toContain('Nirriti · Pouvoir divin');
    expect(scored).toContain('+3 Miracles');
    expect(scored.match(/>Passe</g)).toHaveLength(3);
    const result = submit('takeEffect');
    const pages = reports(result.log, 0);
    expect(pages.map((p) => p.notice?.kind ?? p.phase?.kind)).toEqual([
      'ability',
      'result',
      'end',
      'placement',
    ]);
    const html = renderNotice(result, pages[1]);
    expect(html).toContain('Voie de la loyauté');
    expect(html.match(/<article/g)).toHaveLength(4);
    expect(html).toContain('+6');
    expect(html).toContain('-2');
    expect(html).toContain('+3');
    for (const name of result.names) expect(html).toContain(name);
    for (const id of state.piles.miracle.slice(-3))
      expect(popup + second + html).not.toContain(id);
  },
);

it.each(themes)('TH15 · $id lie le choix du Prêtre au lieu ouvert', (theme) => {
  const { table } = fixture(game());
  table.setDeviceTheme(theme.id);
  const screen = table.reveal(0)!;
  const html = render(Board, {
    props: { screen, submit: noop, cover: noop },
  }).body;
  expect(html).not.toMatch(/data-at="\d+"[^>]+aria-pressed="true"/);
  expect(html).not.toMatch(/<button[^>]+(?:aria-label="Prêtre |class="token)/);
  const tile = board(screen.view, screen.names, [])[2];
  const sheet = render(PlaceSheet, {
    props: { screen, tile, ask: noop },
  }).body;
  expect(sheet).toContain('Choisir un Prêtre');
  expect(sheet).toContain('Prêtre 1');
});

it('TH14 · un bilan par lieu, les soldes restent ceux de chaque décompte', () => {
  const state = round();
  place(state, '0:2:a', 12);
  const { log } = play(state, pass, pass, take, pass, pass, {
    kind: 'takeEffect',
    at: 12,
  });
  const totals = reports(log, 0).flatMap((page) =>
    page.notice?.kind === 'result'
      ? [playerBalances(page.notice.place.entries)[0]]
      : [],
  );
  expect(totals).toHaveLength(2);
  expect(totals[0].find((r) => r.key === 'crowds')).toMatchObject({
    value: 0,
    gain: 0,
  });
  expect(totals[1].find((r) => r.key === 'crowds')).toMatchObject({
    value: 1,
    gain: 1,
  });
  expect(totals[1].find((r) => r.key === 'coins')).toMatchObject({
    value: 11,
    gain: 0,
  });
});

it('TH14 · la carte et son choix de Prêtre sont une seule intervention publique', () => {
  const s = round();
  deal(s, 0, 'M1a', 'M2a');
  const { place } = play(
    s,
    { kind: 'play', card: 'M1a' },
    { kind: 'pick', choice: { field: 'piece', value: '0:2:a' } },
  );
  const steps = roundSteps(place);
  expect(steps).toHaveLength(1);
  expect(steps[0].card).toBe('M1a');
  expect(steps[0].lines.join(' ')).toContain('place un Prêtre de force 2');
  expect(JSON.stringify(steps)).not.toContain('M2a');
});

it('TH14 · chaque groupe de jetons porte le pseudo de son propriétaire, même sur les lieux voisins', () => {
  const state = setup('Orcus');
  place(state, '0:1:a');
  place(state, '0:2:a');
  place(state, '2:3:a', 10);
  place(state, '2:1:a', 11);
  place(state, '3:2:a', 11);
  place(state, '1:1:a', 12);
  const screen = fixture(state).table.reveal(0)!;
  const html = render(Board, {
    props: { screen, submit: noop, cover: noop },
  }).body;
  const tile = (n: number) =>
    html.split('data-at="' + n + '"')[1].split('data-at="')[0];
  const text = (n: number) =>
    tile(n)
      .replace(/<[^>]*>/g, '')
      .replace(/\s/g, '');
  expect(text(10)).toContain('Zoé3');
  expect(text(11)).toContain('Zoé1Luc2');
  expect(text(12)).toContain('Sam1');
  expect(tile(6)).toContain('aria-label="Anubis"');
  expect(text(6)).toContain('2+1=3');
  expect(tile(6)).toContain('À vous de jouer');
  expect(tile(10)).not.toContain('À vous de jouer');
});

it.each(['M3a', 'I2a', 'O2', 'M4a'])(
  'TH14 · %s prévisualise les influences et applique exactement la cible confirmée',
  (id) => {
    const state = setup('Orcus');
    place(state, '0:1:a');
    place(state, '0:2:a');
    if (id !== 'O2') deal(state, 0, id);
    const { table } = fixture(state);
    const { view } = table.reveal(0)!;
    const action = view.options.find(({ decision: d }) =>
      d.kind === 'ability' ? d.id === id : d.kind === 'play' && d.card === id,
    )!;
    const projections = roundPreview(view, action)!;
    expect(projections).toHaveLength(id === 'I2a' ? 1 : 2);
    const choice =
      projections.find((x) => x.piece === '0:2:a') ?? projections[0];
    expect(choice.changes).toContainEqual({
      seat: 0,
      before: 3,
      after: id === 'M3a' ? 5 : id === 'I2a' ? 2 : 1,
    });
    expect(table.read()!.view.revision).toBe(view.revision);
    const result = table.submit(action, choice.piece)!;
    const piece = result.view.pieces['0:2:a'];
    if (id === 'M3a')
      expect(piece.zone).toMatchObject({ kind: 'board', boost: 2 });
    if (id === 'O2') expect(piece.zone.kind).not.toBe('board');
    expect(result.view.revision).toBeGreaterThan(view.revision);
  },
);

it('TH14 · la pose par Miracle présente aussi les Prêtres en réserve avant confirmation', () => {
  const state = round();
  deal(state, 0, 'M1a');
  const { table } = fixture(state);
  const { view } = table.reveal(0)!;
  const action = view.options.find(({ decision }) => decision.kind === 'play')!;
  const option = roundPreview(view, action)?.find((p) => p.piece === '0:2:a');
  expect(option?.changes).toContainEqual({ seat: 0, before: 1, after: 3 });
  const result = table.submit(action, option?.piece)!;
  expect(result.view.pieces['0:2:a'].zone).toMatchObject({
    kind: 'board',
    at: 6,
  });
});

it('TH14c · sépare le coût et le bénéfice des pouvoirs et des cartes de ronde', () => {
  for (const id of Object.keys(abilities)) {
    expect(roundTerms(id).cost).toBeTruthy();
    expect(roundTerms(id).benefit).toBeTruthy();
  }
  for (const c of [...data.miracles, ...data.intrigues]) {
    expect(roundTerms(c.id).benefit).toBeTruthy();
    expect(Boolean(roundTerms(c.id).cost)).toBe(
      ['M5', 'M6'].includes(c.effect),
    );
  }
  expect(roundTerms('M6a')).toEqual({
    cost: '−4 Fidèles',
    benefit: '+1 Foule',
  });
  expect(roundTerms('M3b').benefit).toBe('+7 influence');
  expect(roundTerms('M7a').benefit).toBe('+1 Fidèle ou +4 Pièces');
  expect(
    roundTerms('N1', {
      seat: 1,
      changes: [{ seat: 1, key: 'followers', amount: -3 }],
    }),
  ).toEqual({ cost: '−3 Fidèles', benefit: 'Prêtre de 3 posé' });
});
it('TH14c · Larcin indique le gain réel sans révéler la carte transférée', () => {
  const s = round();
  place(s, '1:1:a');
  deal(s, 0, 'I6a');
  deal(s, 1, 'M3b');
  const { place: recap } = play(
    s,
    { kind: 'play', card: 'I6a' },
    { kind: 'give', card: 'M3b' },
  );
  const [step] = roundSteps(recap);
  expect(roundTerms(step.card!, { seat: 0, changes: step.changes })).toEqual({
    cost: undefined,
    benefit: '+1 carte reçue',
  });
  expect(JSON.stringify(step)).not.toContain('M3b');
});

it.each(themes)(
  'TH14h · $id montre le Gain joué par Duplicité et garde la défausse secrète',
  (theme) => {
    const s = setup('Mars');
    deal(s, 0, 'M1a', 'M7c');
    const { state, log, place } = play(
      s,
      ability('MARS1'),
      pick('M1a', 'card'),
      pick('M7c', 'card'),
      { kind: 'pick', choice: { field: 'variant', value: 'coins' } },
    );
    const pages = reports(log, 0);
    expect(pages.map((page) => page.notice?.kind)).toEqual(['ability']);
    const screen = fixture(state).table.read()!;
    const html = render(ResolutionReport, {
      props: { screen, theme, notice: pages[0].notice!, next: noop },
    }).body;
    expect(html).toContain('Duplicité');
    expect(html).toContain('Gain');
    expect(html).toContain('Sceau noir');
    expect(html).toContain('Gagnez 1 Fidèle ou 4 pièces.');
    expect(html).toContain('+4 Pièces');
    expect(html).toContain('carte-7.webp');
    expect(html).not.toContain('Joue Gain');
    expect(html + JSON.stringify(log)).not.toContain('M1a');
    expect(roundSteps(place)).toHaveLength(1);
  },
);

it('TH14h · le Miracle est annoncé après le choix public de sa cible', () => {
  const s = round();
  deal(s, 0, 'M3b', 'M1a');
  const { state, log } = play(s, { kind: 'play', card: 'M3b' }, pick('0:1:a'));
  expect(reports(log.slice(0, 1), 0)).toEqual([]);
  const pages = reports(log, 0);
  expect(pages.map((p) => p.notice?.kind)).toEqual(['card']);
  const screen = fixture(state).table.read()!;
  const html = render(ResolutionReport, {
    props: {
      screen,
      theme: screen.theme,
      notice: pages[0].notice!,
      next: noop,
    },
  }).body;
  expect(html).toContain('+7 influence');
  expect(html).toContain('Prêtre de force 1');
  expect(html).toContain('Continuer');
  expect(html).not.toContain('M1a');
  expect(reports(log, state.revision)).toEqual([]);
});

it('TH14h · trois Intrigues jouées par le même pouvoir restent visibles dans leur ordre', () => {
  const s = setup('Fortuna', true);
  deal(s, 1, ...s.piles.intrigue.filter((c) => c !== 'I4a'));
  const { state, log } = play(s, ability('F3'), pick('0:3:a'));
  const [page] = reports(log, 0);
  const screen = fixture(state).table.read()!;
  const html = render(ResolutionReport, {
    props: { screen, theme: screen.theme, notice: page.notice!, next: noop },
  }).body;
  expect(html.match(/carte-11.webp/g)).toHaveLength(3);
});

it('TH14c · Gain affiche le choix résolu et conserve le secret des autres cartes', () => {
  const s = round();
  deal(s, 0, 'M7b', 'I2a');
  const { place: recap } = play(
    s,
    { kind: 'play', card: 'M7b' },
    { kind: 'pick', choice: { field: 'variant', value: 'coins' } },
  );
  const [step] = roundSteps(recap);
  expect(
    roundTerms(step.card!, { seat: 0, changes: step.changes }).benefit,
  ).toBe('+7 Pièces');
  expect(JSON.stringify(step)).not.toContain('I2a');
});

it('Distingue la récompense, la défaite et le retour des Prêtres', () => {
  const state = round();
  place(state, '1:1:a');
  const { place: recap } = play(state, pass, pass, take);
  const { table } = fixture(state);
  const screen = table.read()!;
  const html = render(ResolutionReport, {
    props: {
      screen,
      theme: screen.theme,
      notice: { kind: 'result', place: recap },
      next: noop,
    },
  }).body;
  expect(html).toContain('Récompense du lieu');
  expect(html.replace(/<[^>]*>/g, '')).toContain('Défaite · Aumône +2 pièces');
  expect(html).toContain('Retour du lieu');
});

it('Les pouvoirs expliquent les sacrifices et les rituels', () => {
  expect(Object.keys(abilities)).toHaveLength(32);
  for (const { text, cost } of Object.values(abilities))
    expect(cost + text).not.toMatch(/jeton|[≥≤]/i);
  expect(abilities.MARS2.cost).toContain('force 3 ou plus');
  expect(abilities.MARS2.cost).toContain('fin du tour');
  expect(abilities.MARS2.text).toContain('3 autres Prêtres ordinaires');
});

it('B1 · un sacrifice et un retour restent distincts à solde constant', () => {
  const initial = round();
  const source = Object.keys(initial.pieces).find(
    (id) =>
      initial.pieces[id].seat === 0 &&
      initial.pieces[id].zone.kind === 'ready' &&
      initial.pieces[id].value !== 'patriarch',
  )!;
  const next = structuredClone(initial);
  next.pieces[source].zone = { kind: 'stock' };
  next.pieces['0:1:a'].zone = { kind: 'ready' };
  next.contest = null;
  const entry = record(initial, next, [], names).entry;
  const screen = fixture(initial).table.read()!;
  const html = render(ResolutionReport, {
    props: {
      screen,
      theme: screen.theme,
      notice: { kind: 'result', place: recaps([entry], initial.turn)[0] },
      next: noop,
    },
  }).body;
  expect(html).toContain('Prêtres disponibles');
  expect(html).toContain('De retour');
  expect(html).toContain('Indisponible');
  expect(html).not.toContain('Prêtres prêts');
});

it('TH14 · un passage imposé reste distinct du choix de passer', () => {
  const initial = round();
  const result = play(initial, pass, pass);
  result.log[1].forcedPass = true;
  const screen = fixture(initial).table.read()!;
  const html = render(PlaceRecap, {
    props: { screen, place: result.place, live: true },
  }).body;
  expect(html).toContain('Pas de décision');
  expect(html.match(/>Passe</g)).toHaveLength(1);
});

it('B1 · seuls les Prêtres en main sont disponibles, même après la résolution d’un autre lieu', () => {
  const initial = round();
  place(initial, '0:2:a', 8);
  expect(reserve(initial.pieces, 0, 2)).toEqual({ values: [3], patriarch: 2 });
  const result = play(initial, pass, pass, take);
  expect(result.place.entries.at(-1)?.resolution?.totals?.[0]).toMatchObject({
    ready: 3,
    reserve: { values: [1, 3] },
  });
});

it('TH14 · la résolution IA attend OK et montre la carte jouée après le décompte', () => {
  const initial = round();
  deal(initial, 0, 'M7b', 'I2a');
  const { state, log } = play(
    initial,
    { kind: 'play', card: 'M7b' },
    { kind: 'pick', choice: { field: 'variant', value: 'coins' } },
    pass,
  );
  const screen = fixture(state).table.read()!;
  const turn = {
    actor: 0,
    role: 'easy',
    revision: state.revision,
    game: 'demo',
  } as const;
  const html = render(TurnBar, {
    props: { screen: { ...screen, log, bot: turn }, turn, play: noop },
  }).body;
  expect(html).toContain('>OK</button>');
  expect(html).toContain('Carte Miracle');
  expect(html).toContain('+7 Pièces');
  expect(html).not.toContain('I2a');
});

it('TH14 · une Inquisition qui clôt le lieu reste illustrée dans le bilan', () => {
  const initial = round();
  deal(initial, 0, 'I10a');
  const result = play(initial, { kind: 'play', card: 'I10a' }, pass);
  expect(result.place.finished).toBe(true);
  const screen = fixture(initial).table.read()!;
  const html = render(ResolutionReport, {
    props: {
      screen,
      theme: screen.theme,
      notice: { kind: 'result', place: result.place },
      next: noop,
    },
  }).body;
  expect(html).toContain('Carte Intrigue');
  expect(html).toContain('Bloquer effet, Communautés et Aumônes');
});

it('TH14 · aux Taudis, passer ne prive pas IA 2 de la récompense et ne relance pas la ronde', () => {
  const initial = round();
  initial.contest!.at = 3;
  initial.pieces['0:1:a'].zone = { kind: 'ready' };
  place(initial, '1:3:a', 3);
  const { state, log } = play(initial, pass, pass);
  const screen = fixture(state).table.read()!;
  const turn = {
    actor: 1,
    role: 'easy',
    revision: state.revision,
    game: 'demo',
  } as const;
  const html = render(TurnBar, {
    props: {
      screen: { ...screen, names: ['Joueur 1', 'IA 2'], log, bot: turn },
      turn,
      play: noop,
    },
  }).body;
  expect(screen.view.contest?.result?.winner).toBe(1);
  expect(html).toContain('>Passe<');
  expect(html).not.toContain('Au tour de');
  expect(html).toContain('Récompense du lieu');
  expect(html).toContain('IA 2 peut prendre l’effet ou y renoncer.');
  expect(html).toContain('>OK</button>');
  expect(
    play(state, { kind: 'takeEffect', at: 3 }).state.players[1].followers,
  ).toBe(state.players[1].followers + 1);
});
