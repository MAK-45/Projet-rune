import { createServerApp } from './server';
const { ADMIN_PASSWORD, PLAYER_PASSWORD, PORT, ROOMS_DIR } = process.env;
const { server } = createServerApp(
  ADMIN_PASSWORD ?? '',
  PLAYER_PASSWORD ?? '',
  ROOMS_DIR || 'artifacts/rooms',
);
await server.listen(Number(PORT || 2567), '0.0.0.0');
