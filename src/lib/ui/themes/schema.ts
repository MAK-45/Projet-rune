import type { Rune } from '../../engine/types';
import { deities } from '../deities';
import type sample from './packs/cite/theme.json';
export type Theme = Omit<typeof sample, 'art' | 'portraits' | 'scheme'> & {
  portraits?: Partial<Record<Rune, string>>;
  sharedArt?: boolean | string;
  scheme?: 'light' | 'dark';
  art?: Partial<Record<number, string>>;
};
const image = /^[a-z0-9-]+\.(webp|png|svg)$/;
function light(hex: string) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)!
    .map((x) => parseInt(x, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function catalog(files: Record<string, Theme>) {
  const ids = new Set<string>();
  const items = Object.entries(files).map(([path, t]) => {
    function invalid(field: string): never {
      throw new Error(path + ' · ' + field + ' invalide');
    }
    if (
      !t ||
      !t.id ||
      !/^[a-z0-9-]+$/.test(t.id) ||
      path.split('/').at(-2) !== t.id ||
      ids.has(t.id)
    )
      invalid('id');
    ids.add(t.id);
    if (!['grid', 'list', 'gallery', 'balance'].includes(t.layout))
      invalid('layout');
    if (t.scheme !== undefined && !['light', 'dark'].includes(t.scheme))
      invalid('scheme');
    if (
      t.sharedArt !== undefined &&
      typeof t.sharedArt !== 'boolean' &&
      typeof t.sharedArt !== 'string'
    )
      invalid('sharedArt');
    if (!Number.isInteger(t.order)) invalid('order');
    if (!t.preview || !image.test(t.preview)) invalid('preview');
    for (const [rune, filename] of Object.entries(t.portraits ?? {})) {
      if (!Object.hasOwn(deities, rune) || !filename || !image.test(filename))
        invalid('portraits.' + rune);
    }
    for (const [at, filename] of Object.entries(t.art ?? {})) {
      if (!/^(?:[1-9]|1[0-3])$/.test(at) || !filename || !image.test(filename))
        invalid('art.' + at);
    }
    for (const field of ['name', 'description'] as const)
      if (!t[field]?.trim()) invalid(field);
    if (!t.fonts?.title || !t.fonts.body) invalid('fonts');
    const c = t.colors;
    for (const k of [
      'base',
      'surface',
      'text',
      'muted',
      'accent',
      'target',
      'ink',
      'border',
      'focus',
    ] as const)
      if (!/^#[\da-f]{6}$/i.test(c?.[k])) invalid(k);
    function check(a: keyof typeof c, b: keyof typeof c, min: number) {
      const x = light(c[a]),
        y = light(c[b]);
      if ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) < min)
        invalid(a + ' / ' + b);
    }
    for (const bg of ['base', 'surface'] as const) {
      for (const f of ['text', 'muted', 'accent', 'target'] as const)
        check(f, bg, 4.5);
      check('border', bg, 3);
      check('focus', bg, 3);
    }
    check('ink', 'target', 4.5);
    check('ink', 'accent', 4.5);
    return t;
  });
  for (const t of items) {
    if (
      typeof t.sharedArt === 'string' &&
      !items.some((source) => source.id === t.sharedArt && !source.sharedArt)
    )
      throw new Error(t.id + ' · sharedArt invalide');
  }
  return items.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}
