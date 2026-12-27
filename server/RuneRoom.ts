import { Room, ServerError, type Client } from '@colyseus/core';
import { randomInt, randomUUID } from 'node:crypto';
import { createGame, engine, viewFor, type Action } from '../src/lib/engine';
import { matches } from '../src/lib/engine/actions';
import type { Seat } from '../src/lib/engine/types';
import { colors, runes, configure } from '../src/lib/ui/setup';
import { labels, participants } from '../src/lib/ui/session';
import { currentPhase } from '../src/lib/ui/phases';
import { advance } from '../src/lib/ui/advance';
import { decide } from '../src/lib/ui/botController';
import {
  catalog,
  protocol,
  type Command,
  type Control,
  type Login,
  type Member,
  type Rejection,
  type Snapshot,
} from '../src/lib/net/protocol';
import type { Archive, Match } from './persistence';

export type Settings = {
  admin: string;
  player: string;
  archive: Archive;
  active: Set<string>;
  botDelay: number;
  reconnectSeconds: number;
};

// Les réglages du serveur restent dans la fermeture, hors des options de matchmaking.
export function roomClass(settings: Settings) {
  function authenticate(login: Login) {
    if (login?.protocol !== protocol || login.catalog !== catalog)
      throw new ServerError(4101, 'VERSION');
    if (login.password === settings.admin) return true;
    if (login.password !== settings.player)
      throw new ServerError(4102, 'PASSWORD');
    return false;
  }
  return class RuneRoom extends Room {
    maxClients = 5;
    members: Member[] = [];
    nextId = 1;
    sent = new WeakMap<Client, number>();
    match?: Match;
    paused = false;
    failed = false;
    interrupted = false;
    timer?: ReturnType<Room['clock']['setTimeout']>;
    get stopped() {
      return (
        this.failed ||
        this.interrupted ||
        this.paused ||
        this.members.some((m) => !m.connected)
      );
    }
    onCreate(login: Login) {
      if (!authenticate(login)) throw new ServerError(4103, 'NO_HOST');
      this.onMessage('control', (client, message) =>
        this.control(client, message),
      );
      this.onMessage('act', (client, message) => this.act(client, message));
      this.onMessage('sync', (client) => this.sendView(client, true));
    }
    onJoin(client: Client, login: Login) {
      const admin = authenticate(login);
      if (
        this.match ||
        this.members.length >= 5 ||
        (admin && this.members.some((m) => m.admin))
      )
        throw new ServerError(4104, 'FULL');
      if (!admin && !this.members.some((m) => m.admin))
        throw new ServerError(4103, 'NO_HOST');
      const name =
        typeof login.name === 'string' ? login.name.trim().normalize() : '';
      if (
        name.length > 16 ||
        /[\p{Cc}\p{Cf}]/u.test(name) ||
        (name && this.taken(name))
      )
        throw new ServerError(4105, 'NAME');
      client.userData = this.add(name, admin, 'human').id;
      this.changed();
    }
    taken(name: string) {
      return this.members.some(
        (m) => m.name.toLowerCase() === name.toLowerCase(),
      );
    }
    add(name: string, admin: boolean, role: Member['role']) {
      const id = this.nextId++;
      if (!name) {
        let n = 1;
        do name = (role === 'human' ? 'Joueur ' : 'IA ') + n++;
        while (this.taken(name));
      }
      const color = (Object.keys(colors) as Member['color'][]).find(
        (c) => !this.members.some((m) => m.color === c),
      )!;
      const member: Member = {
        name,
        id,
        admin,
        role,
        color,
        rune: 'random',
        ready: role !== 'human',
        connected: true,
      };
      this.members.push(member);
      return member;
    }
    changed() {
      for (const m of this.members) m.ready = m.role !== 'human';
      this.publish();
    }
    sendView(client: Client, full = false) {
      const me = this.members.findIndex((m) => m.id === client.userData);
      if (me < 0) return;
      const save = this.match?.save;
      // Une enveloppe par siège évite tout décalage entre main et plateau.
      const snapshot: Snapshot = {
        code: this.roomId,
        me,
        members: this.members,
        paused: this.paused,
        interrupted: this.interrupted,
        failed: this.failed,
      };
      const logOffset = full ? 0 : (this.sent.get(client) ?? 0);
      if (save)
        snapshot.game = {
          id: save.id,
          view: viewFor(save.state, me as Seat),
          phase: currentPhase(save.state),
          visited: save.visited,
          logOffset,
          log: save.log.slice(logOffset),
        };
      client.send('snapshot', JSON.stringify(snapshot));
      this.sent.set(client, save?.log.length ?? 0);
    }
    publish() {
      this.timer?.clear();
      for (const client of this.clients) this.sendView(client);
      const save = this.match?.save;
      if (!save || save.state.outcome || this.stopped) return;
      const options = engine.getLegalActions(save.state);
      const actor = options[0].actor;
      const bot = this.members[actor].role !== 'human';
      const forced =
        options.length === 1 &&
        (bot || options[0].decision.kind !== 'endTrade');
      if (!bot && !forced) return;
      this.timer = this.clock.setTimeout(
        () => {
          if (this.stopped || save !== this.match?.save) return;
          if (forced) this.play(options[0], undefined, save.participants, true);
          else {
            const { action, updated } = decide(
              save.state,
              save.participants!,
              actor,
            );
            this.play(action, undefined, updated);
          }
        },
        forced ? 10 : settings.botDelay,
      );
    }
    commit(next: Match) {
      try {
        settings.archive.write(next);
      } catch {
        this.failed = true;
        this.publish();
        return false;
      }
      this.match = next;
      settings.active.add(next.save.id);
      this.publish();
      return true;
    }
    play(
      action: Action,
      requestId?: string,
      seats = this.match?.save.participants,
      automatic = false,
    ) {
      const match = this.match!;
      const save = advance(match.save, action, seats, automatic);
      return this.commit({
        ...match,
        save,
        history: [...match.history, { action, requestId }],
      });
    }
    reject(client: Client, code: Rejection['code'], requestId?: string) {
      client.send('reject', {
        code,
        requestId,
        currentRevision: this.match?.save.state.revision,
      });
    }
    act(client: Client, input: Command) {
      const match = this.match;
      const actor = this.members.findIndex(
        (m) => m.id === client.userData,
      ) as Seat;
      if (
        !match ||
        actor < 0 ||
        input?.game !== match.save.id ||
        typeof input.requestId !== 'string' ||
        !/^[\w-]{1,64}$/.test(input.requestId)
      )
        return this.reject(client, 'INVALID');
      const { requestId, revision, decision } = input;
      const action = { actor, revision, decision };
      const reject = (code: Rejection['code']) =>
        this.reject(client, code, requestId);
      const ack = () =>
        client.send('ack', { requestId, revision: revision + 1 });
      const prior = match.history.find(
        (h) => h.action.actor === actor && h.requestId === requestId,
      );
      if (prior)
        return matches(prior.action, action) ? ack() : reject('INVALID');
      const { state } = match.save;
      if (state.outcome || this.interrupted) return reject('ENDED');
      if (this.stopped) return reject('PAUSED');
      if (state.revision !== revision) return reject('STALE');
      const options = engine.getLegalActions(state);
      if (options[0].actor !== actor) return reject('TURN');
      const legal = options.find((a) => matches(a, action));
      if (!legal) return reject('INVALID');
      if (this.play(legal, requestId)) ack();
      else reject('PAUSED');
    }
    control(client: Client, input: Control) {
      const self = this.members.find((m) => m.id === client.userData);
      const invalid = () => this.reject(client, 'CONFIG');
      if (!self || !input || typeof input !== 'object') return invalid();
      if (!self.admin && input.kind !== 'edit' && input.kind !== 'ready')
        return this.reject(client, 'FORBIDDEN');
      if (input.kind === 'reset' && (this.match || this.failed)) {
        this.reset();
        return;
      }
      if (this.match) {
        if (
          input.kind !== 'pause' ||
          this.match.save.state.outcome ||
          this.interrupted
        )
          return invalid();
        this.paused = !this.paused;
        return this.publish();
      }
      if (this.stopped) return invalid();
      switch (input.kind) {
        case 'ready':
          self.ready = !self.ready;
          return this.publish();
        case 'bot':
          if (
            this.members.length >= 5 ||
            typeof input.role !== 'string' ||
            !Object.hasOwn(labels, input.role) ||
            String(input.role) === 'human'
          )
            return invalid();
          this.add('', false, input.role);
          break;
        case 'edit': {
          const target = this.members.find((m) => m.id === input.id);
          if (
            !target ||
            (target !== self && (!self.admin || target.role === 'human'))
          )
            return this.reject(client, 'FORBIDDEN');
          if (
            typeof input.color !== 'string' ||
            !Object.hasOwn(colors, input.color) ||
            (input.rune !== 'random' && !runes.includes(input.rune)) ||
            this.members.some(
              (m) =>
                m !== target &&
                (m.color === input.color ||
                  (input.rune !== 'random' && m.rune === input.rune)),
            )
          )
            return invalid();
          target.color = input.color;
          target.rune = input.rune;
          break;
        }
        case 'up':
        case 'remove': {
          const i = this.members.findIndex((m) => m.id === input.id);
          if (
            i < 0 ||
            (input.kind === 'up' && i === 0) ||
            (input.kind === 'remove' && this.members[i] === self)
          )
            return invalid();
          const [target] = this.members.splice(i, 1);
          if (input.kind === 'up') this.members.splice(i - 1, 0, target);
          else this.clients.find((c) => c.userData === target.id)?.leave(4106);
          break;
        }
        case 'start': {
          if (this.members.length < 2 || !this.members.every((m) => m.ready))
            return invalid();
          const { config, names, roles } = configure(
            this.members.map((m) => ({ ...m, theme: null })),
            '',
            () => randomInt(0x100000000),
          );
          const save = {
            id: randomUUID(),
            version: 1 as const,
            names,
            participants: participants(roles, config.seed, names.length),
            log: [],
            visited: [],
            state: createGame(config),
          };
          if (this.commit({ protocol, save, history: [] })) void this.lock();
          return;
        }
        default:
          return invalid();
      }
      this.changed();
    }
    reset() {
      if (this.match) settings.active.delete(this.match.save.id);
      this.match = undefined;
      this.paused = this.interrupted = this.failed = false;
      this.members = this.members.filter((m) => m.connected);
      void this.unlock();
      this.changed();
    }
    async onLeave(client: Client, consented: boolean) {
      const member = this.members.find((m) => m.id === client.userData);
      if (!member) return;
      member.connected = false;
      this.publish();
      if (!consented && !this.interrupted) {
        try {
          const returned = await this.allowReconnection(
            client,
            settings.reconnectSeconds,
          );
          if (!this.members.includes(member)) {
            returned.leave(4106);
            return;
          }
          member.connected = true;
          this.publish();
          return;
        } catch {
          /* Le délai de reconnexion est écoulé. */
        }
      }
      if (!this.members.includes(member)) return;
      if (this.match) {
        if (!this.match.save.state.outcome) this.interrupted = true;
        this.publish();
      } else {
        this.members = this.members.filter((m) => m !== member);
        if (member.admin) void this.disconnect();
        else this.changed();
      }
    }
    onDispose() {
      if (this.match) settings.active.delete(this.match.save.id);
    }
  };
}
