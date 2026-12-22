import { recaps, reports } from '../../src/lib/ui/resolution';
import { it, expect } from 'vitest';
import { config, simulate } from '../../scripts/simulate';
import { Table } from '../../src/lib/ui/controller';
import { participants, type Role } from '../../src/lib/ui/session';
import { key } from '../../src/lib/ui/storage';
import { memory, fixture } from './fixtures';
import { setup } from '../engine/ability-fixtures';
import { deal } from '../engine/card-fixtures';
import { place } from '../engine/fixtures';
import { chooseAction } from '../../src/lib/ai/policy';

it.each([
  ['human', 'easy'],
  ['standard', 'human'],
  ['human', 'expert'],
  ['human', 'easy', 'standard', 'expert'],
  ['expert', 'human', 'easy', 'standard', 'human'],
  ['human', 'standard', 'standard', 'standard', 'standard'],
] as Role[][])(
  'UI04 TH10 retrouve la partie simulée après interruption (%s, %s)',
  (...roles: Role[]) => {
    const settings = config(roles.length - 1, roles.length);
    const { trace, result } = simulate(
      settings,
      'standard',
      undefined,
      (view, options, _, rng) => {
        const role = roles[view.seat!];
        return chooseAction(
          view,
          options,
          role === 'human' ? 'standard' : role,
          rng,
        );
      },
    );
    expect(result.error).toBeUndefined();
    const store = memory();
    let table = new Table(() => store);
    const theme = 'cite';
    table.setDeviceTheme(theme);
    table.start(
      settings,
      roles.map((_, i) => 'Siège ' + i),
      'mixte',
      roles,
    );
    let screen = table.read()!,
      reloaded = false,
      confirmed = false;
    while (
      !screen.view.outcome &&
      screen.view.revision < trace.actions.length
    ) {
      const { actor, revision } = screen.view;
      expect(screen.theme.id).toBe(theme);
      if (roles[actor!] === 'human') {
        expect(screen.bot).toBeNull();
        if (confirmed && roles.filter((r) => r === 'human').length === 1)
          expect(screen.covered).toBe(false);
        if (screen.covered) screen = table.reveal(actor!)!;
        expect(screen.view.seat).toBe(actor);
        confirmed = true;
        screen = table.submit(trace.actions[revision])!;
      } else {
        expect(screen.bot?.role).toBe(roles[actor!]);
        expect(screen.view.seat).toBeNull();
        expect(screen.view.hand).toEqual([]);
        expect(screen.view.options).toEqual([]);
        expect(screen.view.drawn).toEqual([]);
        expect(screen.covered).toBe(false);
        if (!reloaded && revision > 5) {
          table = new Table(() => store);
          screen = table.load()!;
          reloaded = true;
          confirmed = false;
        }
        const turn = screen.bot;
        expect(() => table.reveal(actor!)).toThrow();
        expect(() => table.submit(trace.actions[revision])).toThrow();
        screen = table.playBot(turn)!;
        const pages = reports(screen.log, revision);
        const entries = screen.log.filter((e) => e.revision > revision);
        expect(entries[0].revision).toBe(revision + 1);
        const decision = trace.actions[revision].decision;
        if (decision.kind === 'preach') {
          expect(pages[0].placement).toMatchObject({
            actor,
            at: decision.at,
            piece: decision.piece,
          });
          expect(pages.filter((p) => p.placement)).toHaveLength(1);
        }
        if (entries[0].resolution) {
          const grouped = recaps(screen.log, entries[0].turn);
          expect(grouped.flatMap((p) => p.entries)).toContain(entries[0]);
          expect(pages.every((p) => p.phase || p.notice)).toBe(true);
          expect(
            pages.filter((p) => p.notice?.kind === 'result').map((p) => p.at),
          ).toEqual(
            entries
              .filter((e) => e.resolution?.finished)
              .map((e) => e.resolution!.at),
          );
        } else if (entries[0].commerce) {
          expect(
            pages.filter((p) => p.title === 'Bilan du commerce'),
          ).toHaveLength(entries.filter((e) => e.commerce === 'end').length);
          expect(
            pages.some(
              (p) => p.phase?.kind === 'trade' || p.phase?.kind === 'prayer',
            ),
          ).toBe(false);
        } else {
          expect(pages[0].title).toBe(screen.names[actor!] + ' a joué');
          expect(pages[0].lines).toEqual(entries[0].lines);
        }
        expect(
          pages.filter((p) => p.title.endsWith(' a joué')).map((p) => p.lines),
        ).toEqual(
          entries
            .filter((e) => e.opponent && !e.resolution && !e.commerce)
            .map((e) => e.lines),
        );
        expect(() => table.playBot(turn)).toThrow();
      }
      expect(screen.view.revision).toBeGreaterThan(revision);
    }
    expect(reloaded).toBe(true);
    expect(screen.view.outcome).toEqual(result.outcome);
    expect(screen.view.hand).toEqual([]);
    expect(JSON.parse(store.getItem(key)!).state).toEqual(
      JSON.parse(JSON.stringify(trace.state)),
    );
  },
  60000,
);

it('UI03 attend le second humain après le don de l’IA et garde les cartes secrètes', () => {
  const s = setup('Poseidon');
  place(s, '2:1:a');
  deal(s, 0, 'I6a', 'I4a');
  deal(s, 1, 'M1a', 'M1b');
  deal(s, 2, 'M2a', 'M2b');
  const { store } = fixture(s);
  const saved = JSON.parse(store.getItem(key)!);
  saved.participants = participants(
    ['human', 'easy', 'human', 'expert'],
    s.config.seed,
    s.players.length,
  );
  store.setItem(key, JSON.stringify(saved));
  const table = new Table(() => store);
  table.load();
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
  const bot = table.submit(pick)!;
  expect(bot.bot?.actor).toBe(1);
  expect(JSON.stringify(bot)).not.toMatch(/M1a|M1b|I4a/);
  const human = table.playBot(bot.bot)!;
  expect(human.covered).toBe(true);
  expect(human.view.actor).toBe(2);
  expect(() => table.playBot(bot.bot)).toThrow();
  const view = table.reveal(2)!.view;
  expect(view.window).toBe('give');
  expect(view.recipient).toBe(0);
  const next = table.submit(view.options[0])!;
  expect(JSON.stringify(next.log)).not.toMatch(/M1a|M1b|M2a|M2b/);
});
