import {
  createGame,
  engine,
  viewFor,
  type Action,
  type Config,
} from '../engine';
import { currentActor } from '../engine/frames';
import type { Seat } from '../engine/types';
import { participants, type Role } from './session';
import { record } from './log';
import { key, restore, type Save } from './storage';
import { preference, setPreference, type Store } from './themes/preferences';
import { themeFor } from './themes/registry';

export class Table {
  #save: Save | null = null;
  #viewer: Seat | null = null;
  #loaded = false;
  #warning = '';
  #store: () => Store;
  constructor(store: () => Store) {
    this.#store = store;
  }
  #unavailable() {
    this.#warning =
      'Stockage indisponible. Gardez cette page ouverte, la partie reste en mémoire.';
  }
  #persist() {
    try {
      this.#store().setItem(key, JSON.stringify(this.#save));
    } catch {
      this.#unavailable();
    }
  }
  load() {
    if (!this.#loaded) {
      this.#loaded = true;
      try {
        this.#save = restore(this.#store());
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('Sauvegarde'))
          this.#warning = error.message;
        else this.#unavailable();
      }
    }
    this.#viewer = null;
    this.#automatic();
    return this.read();
  }
  start(
    config: Config,
    names: string[],
    id: string,
    roles: Role[] = names.map(() => 'human'),
  ) {
    const state = createGame(config);
    const seats = participants(roles, config.seed, state.players.length);
    if (names.length !== state.players.length)
      throw new Error('Sièges invalides');
    this.#viewer = null;
    this.#loaded = true;
    this.#warning = '';
    if (this.#save) {
      const old = this.#save;
      try {
        old.names.forEach((_, i) =>
          setPreference(this.#store(), null, old.id, i),
        );
      } catch {
        this.#unavailable();
      }
    }
    this.#save = {
      id,
      names: [...names],
      participants: seats,
      state,
      version: 1,
      log: [],
      visited: [],
    };
    this.#persist();
    this.#automatic();
  }
  get warning() {
    return this.#warning;
  }
  #actor() {
    const top = this.#save?.state.stack.at(-1);
    return top ? currentActor(top) : undefined;
  }
  read() {
    const save = this.#save;
    if (!save) return null;
    const actor = this.#actor();
    let theme = themeFor();
    try {
      theme = preference(this.#store(), save.id, this.#viewer ?? undefined);
    } catch {
      this.#unavailable();
    }
    return {
      names: save.names,
      log: save.log,
      visited: save.visited,
      theme,
      view: viewFor(save.state, this.#viewer),
      covered: actor !== undefined && this.#viewer === null,
      warning: this.#warning,
    };
  }
  cover() {
    this.#viewer = null;
    return this.read();
  }
  reveal(actor: Seat) {
    if (this.#actor() !== actor) throw new Error('Ce siège ne joue plus.');
    this.#viewer = actor;
    return this.read();
  }
  #step(action: Action) {
    const save = this.#save!;
    const { state, events } = engine.transition(save.state, action);
    const { entry, visited } = record(save.state, state, events, save.names);
    this.#save = {
      ...save,
      state,
      log: entry.lines.length ? [...save.log, entry] : save.log,
      visited:
        state.turn === save.state.turn ? [...save.visited, ...visited] : [],
    };
    this.#persist();
  }
  #automatic() {
    let count = 0;
    while (this.#save && !this.#save.state.outcome) {
      const options = engine.getLegalActions(this.#save.state);
      if (options.length !== 1) break;
      if (++count > 1000) throw new Error('Trop de décisions automatiques');
      this.#step(options[0]);
    }
  }
  submit(action: Action) {
    const save = this.#save;
    if (
      !save ||
      this.#viewer !== action.actor ||
      action.revision !== save.state.revision
    )
      throw new Error('Cette décision n’est plus disponible.');
    this.#step(action);
    this.#automatic();
    if (this.#actor() !== this.#viewer) this.#viewer = null;
    return this.read();
  }
}
export type Screen = NonNullable<ReturnType<Table['read']>>;
