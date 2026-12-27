import { lstatSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

export const credentialsFile = join(homedir(), '.devrecall', 'app.env');

export function readMemorySettings(env: NodeJS.ProcessEnv, home = homedir()) {
  const settings = { ...env };
  if (env.GENIFFY_API_KEY !== undefined || env.GENIFFY_SPACE !== undefined) return settings;

  const file = join(home, '.devrecall', 'app.env');
  const info = lstatSync(file, { throwIfNoEntry: false });
  if (!info) return settings;
  if (!info.isFile() || info.nlink !== 1 || info.size > 16384 ||
      (process.platform !== 'win32' && (info.mode & 0o077) !== 0)) throw Error('INVALID_CREDENTIAL_FILE');
  const raw = readFileSync(file, 'utf8');
  const fields = new Set<string>();
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const field = line.match(/^\s*(GENIFFY_SPACE|GENIFFY_API_KEY)\s*=/)?.[1];
    if (!field || fields.has(field)) throw Error('INVALID_CREDENTIAL_FILE');
    fields.add(field);
  }
  const saved = parseEnv(raw);
  if (fields.size !== 2 || !saved.GENIFFY_API_KEY?.trim() || !saved.GENIFFY_SPACE?.trim()) {
    throw Error('INVALID_CREDENTIAL_FILE');
  }
  settings.GENIFFY_API_KEY = saved.GENIFFY_API_KEY;
  settings.GENIFFY_SPACE = saved.GENIFFY_SPACE;
  return settings;
}
