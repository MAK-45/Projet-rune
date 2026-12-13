import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import Page from '../src/routes/+page.svelte';

test('la page de RUNE se charge dans Node sans DOM', () => {
  expect(typeof document).toBe('undefined');
  const { body } = render(Page);
  expect(body).toContain('<h1');
  expect(body).toContain('>RUNE</h1>');
});
