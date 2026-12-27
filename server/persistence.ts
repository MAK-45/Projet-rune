import {
  mkdirSync,
  writeFileSync,
  renameSync,
  readdirSync,
  statSync,
  unlinkSync,
  readFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { engine, type Action } from '../src/lib/engine';
import type { Save } from '../src/lib/ui/storage';
import { protocol } from '../src/lib/net/protocol';

export type Match = {
  protocol: number;
  save: Save;
  history: { action: Action; requestId?: string }[];
};

export class Archive {
  constructor(private directory: string) {
    mkdirSync(directory, { recursive: true, mode: 0o700 });
  }
  write(match: Match) {
    const file = join(this.directory, match.save.id + '.json');
    writeFileSync(file + '.tmp', JSON.stringify(match), {
      mode: 0o600,
      flush: true,
    });
    renameSync(file + '.tmp', file);
  }
  read(id: string): Match {
    const match: Match = JSON.parse(
      readFileSync(join(this.directory, id + '.json'), 'utf8'),
    );
    const { state } = match.save;
    if (
      match.protocol !== protocol ||
      JSON.stringify(
        engine.replay({
          config: state.config,
          actions: match.history.map((item) => item.action),
        }).state,
      ) !== JSON.stringify(state)
    )
      throw new Error('Reprise incompatible.');
    return match;
  }
  purge(active: Set<string>) {
    for (const name of readdirSync(this.directory)) {
      if (
        !/^[a-f0-9-]{36}\.json(\.tmp)?$/.test(name) ||
        active.has(name.slice(0, 36))
      )
        continue;
      const path = join(this.directory, name);
      if (Date.now() - statSync(path).mtimeMs > 86400000) unlinkSync(path);
    }
  }
}
