import { advance } from './advance';
import { currentPhase } from './phases';
import { decide } from './botController';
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
import { key, restore, type Save } from './storage';
import {
  seatChoice,
  preference,
  setPreference,
  type Store,
} from './themes/preferences';

export class Table {
  #save: Save | null = null;
  #viewer: Seat | null = null;
  #loaded = false;
  #localThemes = new Map<string, string | null>();
  #preferences: Store = {
    getItem: (k) => {
      if (this.#localThemes.has(k)) return this.#localThemes.get(k) ?? null;
      try {
        return this.#store().getItem(k);
      } catch {
        this.#unavailable();
        return null;
      }
    },
    setItem: (k, v) => {
      try {
        this.#store().setItem(k, v);
        this.#localThemes.delete(k);
      } catch {
        this.#localThemes.set(k, v);
        this.#unavailable();
      }
    },
    removeItem: (k) => {
      try {
        this.#store().removeItem(k);
        this.#localThemes.delete(k);
      } catch {
        this.#localThemes.set(k, null);
        this.#unavailable();
      }
    },
  };
  deviceTheme() {
    return preference(this.#preferences);
  }
  setDeviceTheme(id: string) {
    setPreference(this.#preferences, id);
    return this.deviceTheme();
  }
  setSeatTheme(id: string | null) {
    const actor = this.#actor();
    if (!this.#save || actor === undefined || this.#bot())
      throw new Error('Aucun humain actif.');
    setPreference(this.#preferences, id, this.#save.id, actor);
    return this.read();
  }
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
    choices: (string | null)[] = [],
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
          setPreference(this.#preferences, null, old.id, i),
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
    seats.forEach((seat, i) => {
      if (seat.role === 'human' && choices[i])
        setPreference(this.#preferences, choices[i], id, i);
    });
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
  #bot() {
    const actor = this.#actor();
    if (actor === undefined) return null;
    const player = this.#save?.participants?.[actor];
    if (!player || player.role === 'human') return null;
    return {
      actor,
      role: player.role,
      revision: this.#save!.state.revision,
      game: this.#save!.id,
    };
  }
  playBot(turn: NonNullable<ReturnType<Table['read']>>['bot']) {
    const current = this.#bot();
    if (
      !turn ||
      !current ||
      turn.game !== current.game ||
      turn.revision !== current.revision ||
      turn.actor !== current.actor
    )
      throw new Error('Tour IA périmé.');
    const save = this.#save!;
    const { action, updated } = decide(
      save.state,
      save.participants!,
      current.actor,
    );
    this.#step(action, updated);
    this.#automatic();
    return this.read();
  }
  read() {
    const save = this.#save;
    if (!save) return null;
    const actor = this.#actor();
    const bot = this.#bot();
    const frame = save.state.stack.at(-1)?.kind;
    const choice =
      actor !== undefined && !bot
        ? seatChoice(this.#preferences, save.id, actor)
        : null;
    // Le rideau masque les cartes, pas la préférence du prochain humain.
    const humans = save.participants?.flatMap((p, i) =>
      p.role === 'human' ? [i] : [],
    );
    const solo = humans?.length === 1;
    const theme = preference(
      this.#preferences,
      save.id,
      this.#viewer ?? (solo ? humans[0] : bot ? undefined : actor),
    );
    return {
      names: save.names,
      phase: currentPhase(save.state),
      effectOffer: frame === 'winner' || frame === 'community' ? frame : null,
      log: save.log,
      visited: save.visited,
      theme,
      choice,
      bot,
      solo,
      view: viewFor(save.state, bot ? null : this.#viewer),
      covered: !bot && actor !== undefined && this.#viewer === null,
      warning: this.#warning,
    };
  }
  cover() {
    this.#viewer = null;
    return this.read();
  }
  reveal(actor: Seat) {
    if (this.#bot() || this.#actor() !== actor)
      throw new Error('Ce siège ne joue plus.');
    this.#viewer = actor;
    return this.read();
  }
  #step(action: Action, seats = this.#save?.participants, automatic = false) {
    this.#save = advance(this.#save!, action, seats, automatic);
    this.#persist();
  }
  #automatic() {
    let count = 0;
    while (this.#save && !this.#save.state.outcome) {
      const options = engine.getLegalActions(this.#save.state);
      if (options.length !== 1) break;
      // Même sans achat possible, laisser le joueur consulter le marché.
      if (options[0].decision.kind === 'endTrade' && !this.#bot()) break;
      if (++count > 1000) throw new Error('Trop de décisions automatiques');
      this.#step(options[0], this.#save.participants, true);
    }
    const actor = this.#actor();
    if (!this.#bot()) {
      if (
        actor !== undefined &&
        this.#save?.state.stack.at(-1)?.kind === 'intention' &&
        this.#save.participants?.filter((p) => p.role === 'human').length === 1
      )
        this.#viewer = actor;
      else if (actor !== this.#viewer) this.#viewer = null;
    }
  }
  submit(action: Action, piece?: string) {
    const save = this.#save;
    if (
      !save ||
      this.#viewer !== action.actor ||
      action.revision !== save.state.revision
    )
      throw new Error('Cette décision n’est plus disponible.');
    this.#step(action);
    // Le choix préparé dans la tuile doit toujours être proposé par le moteur.
    if (
      piece &&
      this.#save?.state.stack.at(-1)?.kind === 'select' &&
      this.#actor() === action.actor
    ) {
      const target = engine
        .getLegalActions(this.#save.state)
        .find(
          ({ decision: d }) =>
            d.kind === 'pick' &&
            d.choice.field === 'piece' &&
            d.choice.value === piece,
        );
      if (target) this.#step(target);
    }
    this.#automatic();
    return this.read();
  }
}
export type Screen = NonNullable<ReturnType<Table['read']>>;
