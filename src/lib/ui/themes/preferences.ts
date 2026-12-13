import { themeFor } from './registry';
export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const key = 'rune.ui.v1.defaultTheme';
const playerKey = (id: string, seat: number) =>
  'rune.ui.v1.local.' + id + '.' + seat;
export function preference(store: Store, id?: string, seat?: number) {
  const local =
    id && seat !== undefined ? store.getItem(playerKey(id, seat)) : null;
  return themeFor(local ?? store.getItem(key));
}
export function setPreference(
  store: Store,
  value: string | null,
  id?: string,
  seat?: number,
) {
  const name = id && seat !== undefined ? playerKey(id, seat) : key;
  if (value) store.setItem(name, themeFor(value).id);
  else store.removeItem(name);
}
