import { it, expect } from 'vitest';
import { placeArt } from '../../src/lib/ui/library';
import { catalog } from '../../src/lib/ui/themes/schema';
import { themes, themeFor } from '../../src/lib/ui/themes/registry';
import { preference, setPreference } from '../../src/lib/ui/themes/preferences';
const base = themeFor();
it('TH03 découvre La Cité et accepte un autre dossier en grille', () => {
  expect(themes.map((t) => t.id)).toEqual([
    'cite',
    'rapport',
    'rapport-sombre',
  ]);
  expect(placeArt(9, { ...base, id: 'test', art: {} })).toBe('/rune.svg');
  expect(
    catalog({
      './packs/test/theme.json': { ...base, id: 'test', order: 2 },
      './packs/cite/theme.json': base,
    })[0],
  ).toBe(base);
});
it('TH04 signale la propriété fautive', () => {
  for (const patch of [
    { id: '../test' },
    { layout: 'absent' },
    { sharedArt: 'absent' },
    { preview: '../a.png' },
    { art: { 9: '../a.png' } },
    { name: '' },
    { colors: { ...base.colors, text: base.colors.base } },
  ])
    expect(() =>
      catalog({ './cite/theme.json': { ...base, ...patch } }),
    ).toThrow('cite');
  expect(() =>
    catalog({
      'a/cite/theme.json': base,
      'b/cite/theme.json': base,
    }),
  ).toThrow('id');
});
it('TH09 le défaut reste indépendant des préférences du siège', () => {
  const map = new Map<string, string>();
  const store = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
    removeItem: (k: string) => map.delete(k),
  };
  setPreference(store, base.id);
  setPreference(store, base.id, 'partie', 0);
  expect(map.size).toBe(2);
  setPreference(store, null, 'partie', 0);
  expect(preference(store, 'partie', 0)).toBe(base);
  expect(themeFor('absent')).toBe(base);
});
