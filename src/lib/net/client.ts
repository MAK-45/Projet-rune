import { Client, type Room } from 'colyseus.js';
import type { Action } from '../engine';
import {
  catalog,
  protocol,
  messages,
  mergeSnapshot,
  type Rejection,
  type Snapshot,
  type Control,
  type Command,
} from './protocol';

const errors: Record<number, string> = {
  4101: messages.VERSION,
  4102: 'Mot de passe incorrect.',
  4103: 'Aucun salon disponible. Attendez la création du salon par l’administrateur.',
  4104: 'Salon complet, déjà lancé ou administrateur déjà présent.',
  4105: 'Pseudo indisponible. Choisissez un autre nom.',
  4212: 'Code de salon inconnu ou partie déjà lancée.',
};
export function connectionError(error: unknown) {
  return (
    errors[(error as { code: number })?.code] ??
    'Serveur inaccessible. Vérifiez la connexion et réessayez.'
  );
}

export type Status = 'idle' | 'connecting' | 'online' | 'reconnecting';
type Update = {
  status: Status;
  snapshot?: Snapshot;
  pending?: string;
  error?: string;
};

export class Connection {
  private room?: Room;
  private generation = 0;
  private data: Update = { status: 'idle' };
  private piece?: string;
  private endpoint = '';
  private update(patch: Partial<Update>) {
    this.data = { ...this.data, ...patch };
    this.notify(this.data);
  }
  constructor(private notify: (data: Update) => void) {}
  private remember(token?: string) {
    try {
      if (token)
        sessionStorage.setItem(
          'culte.reconnect',
          JSON.stringify({ token, endpoint: this.endpoint }),
        );
      else sessionStorage.removeItem('culte.reconnect');
    } catch {
      /* Le navigateur refuse la reprise après actualisation. */
    }
  }
  restore() {
    try {
      const cached = JSON.parse(
        sessionStorage.getItem('culte.reconnect') ?? 'null',
      );
      if (cached?.token && cached.endpoint) {
        this.endpoint = cached.endpoint;
        void this.retry(cached.token, ++this.generation);
      }
    } catch {
      this.remember();
    }
  }
  async join(endpoint: string, password: string, name: string, code: string) {
    const generation = ++this.generation;
    this.endpoint = endpoint;
    this.update({ status: 'connecting', error: '' });
    try {
      const client = new Client(endpoint);
      const login = { password, name, catalog, protocol };
      const room = code
        ? await client.joinById(code, login)
        : await client.joinOrCreate('culte', login);
      this.bind(room, generation);
    } catch (error) {
      if (generation === this.generation)
        this.update({ status: 'idle', error: connectionError(error) });
    }
  }
  private async retry(token: string, generation: number) {
    this.update({ status: 'reconnecting', pending: undefined });
    const until = Date.now() + 120000;
    while (generation === this.generation && Date.now() < until) {
      try {
        const room = await new Client(this.endpoint).reconnect(token);
        this.bind(room, generation);
        return;
      } catch (error) {
        if ((error as { code: number }).code === 4212) break;
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
    if (generation === this.generation)
      this.leave(
        'Reconnexion impossible. La partie a été interrompue ou le salon a fermé.',
      );
  }
  private bind(room: Room, generation: number) {
    if (generation !== this.generation) {
      void room.leave();
      return;
    }
    this.room = room;
    this.piece = undefined;
    this.remember(room.reconnectionToken);
    room.onMessage('snapshot', (raw: string) => {
      if (this.room !== room) return;
      const snapshot = mergeSnapshot(this.data.snapshot, JSON.parse(raw));
      if (!snapshot) {
        room.send('sync');
        return;
      }
      this.update({ status: 'online', snapshot });
    });
    room.onMessage('ack', ({ requestId, revision }) => {
      if (this.room !== room || this.data.pending !== requestId) return;
      this.update({ pending: undefined });
      const view = this.data.snapshot?.game?.view;
      const piece = this.piece;
      this.piece = undefined;
      if (piece && view && view.revision === revision) {
        const next = view.options.find(
          ({ decision: d }) =>
            d.kind === 'pick' &&
            d.choice.field === 'piece' &&
            d.choice.value === piece,
        );
        if (next) this.submit(next);
      }
    });
    room.onMessage('reject', ({ code, requestId }: Rejection) => {
      if (this.room !== room) return;
      if (requestId === this.data.pending) {
        this.piece = undefined;
        this.update({ pending: undefined });
      }
      this.update({ error: messages[code] });
      room.send('sync');
    });
    room.onLeave((code) => {
      if (this.room !== room) return;
      this.room = undefined;
      if (code === 4106 || code === 4000 || code === 4201)
        this.leave('Vous avez quitté le salon.');
      else void this.retry(room.reconnectionToken, generation);
    });
    room.send('sync');
  }
  control(input: Control) {
    this.update({ error: '' });
    this.room?.send('control', input);
  }
  submit(action: Action, piece?: string) {
    const { snapshot, pending, status } = this.data;
    const game = snapshot?.game;
    if (
      status !== 'online' ||
      pending ||
      !game ||
      snapshot?.paused ||
      game.view.revision !== action.revision ||
      game.view.seat !== action.actor
    )
      return;
    const requestId = crypto.randomUUID();
    this.piece = piece;
    this.update({ pending: requestId, error: '' });
    this.room?.send<Command>('act', {
      game: game.id,
      requestId,
      revision: action.revision,
      decision: action.decision,
    });
  }
  dismiss() {
    this.update({ error: '' });
  }
  leave(error = '') {
    ++this.generation;
    this.remember();
    const room = this.room;
    this.room = undefined;
    void room?.leave();
    this.update({
      status: 'idle',
      pending: undefined,
      snapshot: undefined,
      error,
    });
  }
}
