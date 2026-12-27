import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { beforeAll, afterAll, expect, test, vi } from 'vitest';
import { Client, type Room } from 'colyseus.js';
import { createServerApp } from '../../server/server';
import { chooseAction } from '../../src/lib/ai/policy';
import { viewFor } from '../../src/lib/engine';
import {
  catalog,
  mergeSnapshot,
  protocol,
  type Rejection,
  type Snapshot,
  type Control,
} from '../../src/lib/net/protocol';

// Les sièges, la distribution et les décisions du serveur sont reproductibles.
vi.mock(import('node:crypto'), async (original) => ({
  ...(await original()),
  randomInt: () => 1,
}));

const dir = mkdtempSync(join(tmpdir(), 'culte-'));
const { server, http, archive } = createServerApp(
  'host-test',
  'guest-test',
  dir,
  1,
  1,
);
let sdk: Client;
const login = { name: 'Alix', password: 'host-test', catalog, protocol };
const guest = { ...login, name: 'Camille', password: 'guest-test' };
beforeAll(async () => {
  await server.listen(0, '127.0.0.1');
  sdk = new Client('ws://127.0.0.1:' + (http.address() as AddressInfo).port);
});
afterAll(async () => {
  await server.gracefullyShutdown(false);
  rmSync(dir, { recursive: true, force: true });
});

class Peer {
  state!: Snapshot;
  rejects: Rejection[] = [];
  acks: string[] = [];
  constructor(public room: Room) {
    room.onMessage('snapshot', (raw: string) => {
      this.state = mergeSnapshot(this.state, JSON.parse(raw))!;
    });
    room.onMessage('reject', (reason: Rejection) => this.rejects.push(reason));
    room.onMessage('ack', ({ requestId }) => this.acks.push(requestId));
  }
  control(input: Control) {
    this.room.send('control', input);
  }
  async rejected(code: Rejection['code']) {
    await until(() => !!this.rejects.length);
    expect(this.rejects.shift()?.code).toBe(code);
  }
  command(requestId: string) {
    const game = this.state.game!;
    return {
      game: game.id,
      requestId,
      revision: game.view.revision,
      decision: game.view.options[0]?.decision,
    };
  }
}
async function until(check: () => boolean) {
  await vi.waitFor(() => expect(check()).toBe(true), {
    timeout: 4000,
    interval: 5,
  });
}
async function pair() {
  const a = new Peer(await sdk.create('culte', login));
  const b = new Peer(await sdk.joinById(a.room.roomId, guest));
  await until(() => a.state?.members.length === 2 && !!b.state);
  return [a, b];
}
async function start(a: Peer, b: Peer) {
  a.control({ kind: 'ready' });
  b.control({ kind: 'ready' });
  await until(() => a.state.members.every((m) => m.ready));
  a.control({ kind: 'start' });
  await until(() => !!a.state.game && !!b.state.game);
}

test('NET04 · authentification, droits, capacité et confirmations', async () => {
  await expect(sdk.create('culte', guest)).rejects.toMatchObject({
    code: 4103,
  });
  await expect(
    sdk.create('culte', { ...login, password: 'incorrect' }),
  ).rejects.toMatchObject({ code: 4102 });
  const [a, b] = await pair();
  const join = (options: typeof guest) => sdk.joinById(a.room.roomId, options);
  await expect(join({ ...guest, protocol: 0 })).rejects.toMatchObject({
    code: 4101,
  });
  await expect(join({ ...guest, password: 'incorrect' })).rejects.toMatchObject(
    { code: 4102 },
  );
  await expect(join(guest)).rejects.toMatchObject({ code: 4105 });
  b.control({ kind: 'start' });
  await b.rejected('FORBIDDEN');
  b.control({
    kind: 'edit',
    id: b.state.members[1].id,
    color: 'red',
    rune: 'random',
  });
  await b.rejected('CONFIG');
  a.control({ kind: 'ready' });
  a.control({ kind: 'start' });
  await a.rejected('CONFIG');
  for (let i = 0; i < 3; i++) a.control({ kind: 'bot', role: 'easy' });
  await until(() => a.state.members.length === 5);
  expect(a.state.members[0].ready).toBe(false);
  await expect(join({ ...guest, name: 'Lou' })).rejects.toMatchObject({
    code: 4104,
  });
  await b.room.leave();
  await a.room.leave();
});

test('NET02–03 · décisions concurrentes, reconnexion et interruption', async () => {
  const [a, b] = await pair();
  await start(a, b);
  const [active, other] = a.state.game!.view.actor === 0 ? [a, b] : [b, a];
  const cmd = active.command('a');
  other.room.send('act', { ...cmd, actor: active.state.me });
  await other.rejected('TURN');
  active.room.send('act', { ...cmd, decision: { kind: 'fake' } });
  await active.rejected('INVALID');
  active.room.send('act', cmd);
  active.room.send('act', cmd);
  active.room.send('act', { ...cmd, requestId: 'b' });
  await active.rejected('STALE');
  expect(active.acks).toEqual(['a', 'a']);
  active.room.send('act', { ...cmd, decision: { kind: 'fake' } });
  await active.rejected('INVALID');
  const token = b.room.reconnectionToken;
  await b.room.leave(false);
  await until(() => !a.state.members[1].connected);
  const revision = a.state.game!.view.revision;
  a.room.send('act', a.command('pause'));
  await a.rejected('PAUSED');
  const back = new Peer(await sdk.reconnect(token));
  await until(() => !!back.state?.game && a.state.members[1].connected);
  expect(back.state.me).toBe(1);
  expect(back.state.game?.view.revision).toBe(revision);
  await back.room.leave(false);
  await until(() => a.state.interrupted);
  expect(a.state.game?.view.outcome).toBeFalsy();
  await a.room.leave();
});

test('NET05 · panne de sauvegarde sans accusé de succès', async () => {
  const [a, b] = await pair();
  await start(a, b);
  const active = a.state.game!.view.actor === 0 ? a : b;
  const cmd = active.command('a');
  const spy = vi.spyOn(archive, 'write').mockImplementationOnce(() => {
    throw Error();
  });
  active.room.send('act', cmd);
  await active.rejected('PAUSED');
  spy.mockRestore();
  expect(active.state.failed).toBe(true);
  expect(active.state.game?.view.revision).toBe(cmd.revision);
  expect(active.acks).toEqual([]);
  await b.room.leave();
  await a.room.leave();
});

test('NET01 · deux clients et une IA jusqu’au résultat, vues privées et rejeu', async () => {
  const [a, b] = await pair();
  a.control({ kind: 'bot', role: 'standard' });
  await until(() => a.state.members.length === 3);
  await start(a, b);
  const initial = archive.read(a.state.game!.id);
  for (const client of [a, b]) {
    const { game, me } = client.state;
    expect(game?.view).toEqual(
      JSON.parse(JSON.stringify(viewFor(initial.save.state, me as 0 | 1))),
    );
    expect(JSON.stringify(client.state)).not.toMatch(
      /"(seed|rng|stack|password|theme)":/,
    );
  }
  let moves = 0;
  while (!a.state.game!.view.outcome && ++moves < 3000) {
    const { actor, revision } = a.state.game!.view;
    if (actor !== 2) {
      const client = actor === 0 ? a : b;
      await until(() => client.state.game!.view.revision >= revision);
      const view = client.state.game!.view;
      if (view.revision !== revision) continue;
      if (
        view.options.length !== 1 ||
        view.options[0].decision.kind === 'endTrade'
      ) {
        const { action } = chooseAction(view, view.options, 'standard', moves);
        client.room.send('act', {
          ...client.command('turn-' + moves),
          decision: action.decision,
        });
      }
    }
    await until(() => a.state.game!.view.revision > revision);
  }
  const game = a.state.game!;
  expect(game.view.outcome).toBeTruthy();
  await until(() => !!b.state.game?.view.outcome);
  expect(b.state.game?.view.outcome).toEqual(game.view.outcome);
  const replay = archive.read(game.id);
  expect(game.log).toEqual(JSON.parse(JSON.stringify(replay.save.log)));
  expect(replay.history.length).toBe(game.view.revision);
  expect(replay.save.state.outcome).toEqual(game.view.outcome);
  a.control({ kind: 'reset' });
  await until(() => !b.state.game);
  await b.room.leave();
  await a.room.leave();
}, 60000);

test('Connexion directe par mot de passe, gestion et pause depuis le client du jeu', async () => {
  const { Connection } = await import('../../src/lib/net/client');
  const endpoint = 'ws://127.0.0.1:' + (http.address() as AddressInfo).port;
  const states: Snapshot[] = [];
  const clients = [0, 1].map(
    (i) =>
      new Connection((data) => {
        if (data.snapshot) states[i] = data.snapshot;
      }),
  );
  const [host, player] = clients;
  try {
    await host.join(endpoint, login.password, '', '');
    await until(() => !!states[0]);
    await player.join(endpoint, guest.password, '', '');
    await until(() => !!states[1] && states[0].members.length === 2);
    expect(states[0].code).toBe(states[1].code);
    expect(states[0].members.map((m) => m.admin)).toEqual([true, false]);
    host.control({ kind: 'ready' });
    player.control({ kind: 'ready' });
    await until(() => states[0].members.every((m) => m.ready));
    host.control({ kind: 'start' });
    await until(() => !!states[0].game && !!states[1].game);
    host.control({ kind: 'pause' });
    await until(() => states.every((s) => s.paused));
    host.control({ kind: 'pause' });
    await until(() => states.every((s) => !s.paused));
    const actor = states[0].game!.view.actor!;
    const action = states[actor].game!.view.options[0];
    clients[actor].submit(action);
    clients[actor].submit(action);
    await until(() => states.every((s) => s.game!.view.revision === 1));
    expect(archive.read(states[0].game!.id).history).toHaveLength(1);
  } finally {
    player.leave();
    host.leave();
  }
}, 15000);
