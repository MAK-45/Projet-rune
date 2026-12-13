import { catalog, type Theme } from './schema';
export const themes = catalog(
  import.meta.glob<Theme>('./packs/*/theme.json', {
    eager: true,
    import: 'default',
  }),
);
export function themeFor(id?: string | null) {
  return (
    themes.find((t) => t.id === id) ??
    themes.find((t) => t.id === 'obsidienne')!
  );
}
export function variables(t: Theme) {
  return Object.entries({ ...t.colors, ...t.fonts })
    .map(([k, v]) => '--' + k + ':' + v)
    .join(';');
}
