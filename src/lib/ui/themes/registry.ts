import { base } from '$app/paths';
import { catalog, type Theme } from './schema';
export const themes = catalog(
  import.meta.glob<Theme>('./packs/*/theme.json', {
    eager: true,
    import: 'default',
  }),
);
export function themeFor(id?: string | null) {
  return (
    themes.find((t) => t.id === id) ?? themes.find((t) => t.id === 'cite')!
  );
}
export function variables(t: Theme) {
  const cover =
    t.layout === 'gallery'
      ? { cover: 'url(' + base + '/' + t.id + '/' + t.preview + ')' }
      : {};
  return Object.entries({ ...t.colors, ...t.fonts, ...cover })
    .map(([k, v]) => '--' + k + ':' + v)
    .join(';');
}
