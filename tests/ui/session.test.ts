import { it, expect } from 'vitest';
import { render } from 'svelte/server';
import { chooseAction, botSeed } from '../../src/lib/ai/policy';
import { Table } from '../../src/lib/ui/controller';
import { config } from '../../scripts/simulate';
import { label, task, optionCard, detail } from '../../src/lib/ui/decisions';
import { memory } from './fixtures';
import SessionEnd from '../../src/lib/ui/SessionEnd.svelte';
import { cardInfo } from '../../src/lib/ui/library';

it.each([2, 5])(
  'UI04 TH09 déroule une partie locale à %i avec interruptions et vérifie chaque option',
  (count) => {
    const store = memory();
    let table = new Table(() => store);
    const settings = config(count - 1, count);
    const seeds = settings.seats.map((_, i) => botSeed(settings.seed, i));
    const names = ['Sam', 'Lou', 'Léa', 'Noé', 'Jim'].slice(0, count);
    table.start(settings, names, 'locale');
    store.setItem('rune.ui.v1.local.locale.1', 'ancien');
    let screen = table.read()!,
      steps = 0;
    while (!screen.view.outcome && steps++ < 2000) {
      if (steps % 31 === 0) {
        table = new Table(() => store);
        screen = table.load()!;
        expect(screen.covered).toBe(true);
      }
      const actor = screen.view.actor!;
      if (screen.covered) {
        expect(screen.view.hand).toEqual([]);
        screen = table.reveal(actor)!;
      }
      expect(screen.theme.id).toBe('obsidienne');
      const v = screen.view;
      expect(task(v, names)).toBeTruthy();
      for (const a of v.options) {
        expect(label(v, a)).toBeTruthy();
        expect(typeof detail(v, a)).toBe('string');
        const id = optionCard(v, a);
        if (id) expect(cardInfo(id).text).toBeTruthy();
      }
      const move = chooseAction(v, v.options, 'standard', seeds[actor]);
      seeds[actor] = move.botRng;
      screen = table.submit(move.action)!;
      if (!screen.view.outcome && screen.view.actor !== actor)
        expect(screen.covered).toBe(true);
    }
    expect(screen.view.outcome).not.toBeNull();
    expect(screen.view.hand).toEqual([]);
    const loaded = new Table(() => store).load()!;
    expect(loaded.view).toEqual(screen.view);
    expect(render(SessionEnd, { props: { screen: loaded } }).body).toContain(
      names[screen.view.outcome!.winner],
    );
  },
  60000,
);
