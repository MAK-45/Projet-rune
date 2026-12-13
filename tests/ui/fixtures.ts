import { Table } from '../../src/lib/ui/controller';
import { key, type Save } from '../../src/lib/ui/storage';
import type { GameState } from '../../src/lib/engine';
export function memory() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}
export function fixture(state: GameState) {
  const store = memory();
  const save: Save = {
    version: 1,
    id: 'demo',
    state,
    names: ['Alix', 'Sam', 'Zoé', 'Luc', 'Tom'].slice(0, state.players.length),
    log: [],
    visited: [],
  };
  store.setItem(key, JSON.stringify(save));
  const table = new Table(() => store);
  table.load();
  return { table, store };
}
