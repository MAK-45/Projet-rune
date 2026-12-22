import { it, expect } from 'vitest';
import { render } from 'svelte/server';
import Market from '../../src/lib/ui/Market.svelte';
import { reports } from '../../src/lib/ui/resolution';
import { game } from '../engine/fixtures';
import { deal } from '../engine/card-fixtures';
import { fixture } from './fixtures';
import { cardInfo } from '../../src/lib/ui/library';

function market(crowds: number) {
  const s = game();
  s.players[0].coins = 0;
  s.players[0].crowds = crowds;
  deal(s, 0, 'I1a');
  const { table } = fixture(s);
  table.reveal(0);
  function play(kind: string) {
    const a = table.read()!.view.options.find((o) => o.decision.kind === kind)!;
    return table.submit(a)!;
  }
  const screen = play('pray');
  const html = render(Market, {
    props: { screen, submit: () => {}, cover: () => {} },
  }).body;
  return { html, play, screen };
}
it('Le Palais affiche les prix hors budget et les prières grisées sans Foule', () => {
  const { html, screen, play } = market(0);
  expect(html).toContain('Il manque');
  expect(html).toContain('Une Foule au minimum');
  expect(html).not.toContain('Appliquer cet effet');
  for (const card of screen.view.market)
    if (card) expect(html).toContain(cardInfo(card).title);
  const sold = play('sell');
  expect(reports(sold.log, screen.view.revision)).toEqual([]);
  const done = play('endTrade');
  const pages = reports(done.log, sold.view.revision);
  expect(pages[0].lines.join(' ')).toContain('vend une Intrigue');
  expect(JSON.stringify(pages)).not.toContain(cardInfo('I1a').title);
});
it('Avec une Foule, les effets accessibles correspondent aux options du moteur', () => {
  const { html, screen, play } = market(1);
  expect(screen.view.window).toBe('prayer');
  expect(html.match(/Appliquer cet effet/g)).toHaveLength(
    screen.view.options.filter((a) => a.decision.kind === 'prayerEffect')
      .length,
  );
  expect(play('skipPrayer').view.window).toBe('trade');
});

it('Le bilan du commerce affiche le solde et reste masqué pour le joueur solo', () => {
  const { screen, play } = market(0);
  const sold = play('sell');
  const done = play('endTrade');
  expect(reports(done.log, screen.view.revision)[0].tradeBalance).toBe(
    sold.view.players[0].coins,
  );
  expect(
    reports(done.log, screen.view.revision, true).some(
      (p) => p.title === 'Bilan du commerce',
    ),
  ).toBe(false);
});
