import { createContext } from 'svelte';
import type { Table } from './controller';
export const [getTable, setTable] = createContext<Table>();
