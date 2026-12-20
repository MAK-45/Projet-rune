import { existsSync } from 'node:fs';
import { portrait } from '../src/lib/ui/library';
import { runes } from '../src/lib/ui/setup';
import { deities } from '../src/lib/ui/deities';
import { getCatalog } from '../src/lib/engine/catalog';
import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import Page from '../src/routes/+page.svelte';

test('la page de CULTE se charge dans Node sans DOM', () => {
  expect(typeof document).toBe('undefined');
  const { body } = render(Page);
  expect(body).toContain('<h1');
  expect(body).toContain('>CULTE</h1>');
});

test('les divinités correspondent aux puissances du tableau 20', () => {
  const { power } = getCatalog('prototype-1');
  expect(
    Object.fromEntries(
      Object.entries(power).map(([id, { light, dark }]) => [
        deities[id as keyof typeof deities],
        [light, dark],
      ]),
    ),
  ).toEqual({
    Cthulhu: [21, 23],
    Fafnir: [20, 22],
    Athéisme: [19, 27],
    Nirriti: [18, 24],
    Anubis: [17, 29],
    Tiamat: [16, 28],
    Janus: [15, 25],
    Arachné: [14, 26],
  });
});

test('chaque divinité a son propre portrait et le tirage aléatoire conserve le sien', () => {
  const paths = runes.map((rune) => portrait(rune));
  expect(new Set(paths).size).toBe(8);
  expect(portrait('random')).toBe('/obsidienne/portrait-16.webp');
  for (const path of paths) {
    expect(path).toMatch(/^\/(obsidienne|cite)\/portrait-[a-z]+\.webp$/);
    expect(existsSync('static' + path)).toBe(true);
  }
});
