import { createServer } from 'node:http';
import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Archive } from './persistence';
import { roomClass } from './RuneRoom';

export function createServerApp(
  admin: string,
  player: string,
  directory: string,
  botDelay = 3000,
  reconnectSeconds = 120,
) {
  if (!admin || !player || admin === player)
    throw new Error(
      'Définissez ADMIN_PASSWORD et PLAYER_PASSWORD avec deux valeurs distinctes.',
    );
  const http = createServer((req, res) => {
    if (req.url === '/health') res.end('ok');
    else res.writeHead(404).end();
  });
  const server = new Server({
    transport: new WebSocketTransport({ server: http, maxPayload: 16384 }),
    greet: false,
    gracefullyShutdown: false,
  });
  const archive = new Archive(directory);
  const active = new Set<string>();
  server.define(
    'culte',
    roomClass({ admin, player, archive, active, botDelay, reconnectSeconds }),
  );
  const purge = () => archive.purge(active);
  purge();
  const interval = setInterval(purge, 3600000);
  interval.unref();
  server.onShutdown(() => clearInterval(interval));
  return { server, http, archive };
}
