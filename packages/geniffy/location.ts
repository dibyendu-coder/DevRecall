import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

export const credentialsFile = join(homedir(), '.devrecall', 'app.env');

export function readMemorySettings(env: NodeJS.ProcessEnv) {
  const settings = { ...env };
  if (settings.GENIFFY_API_KEY) return settings;

  try {
    const saved = parseEnv(readFileSync(credentialsFile, 'utf8'));
    settings.GENIFFY_API_KEY = saved.GENIFFY_API_KEY;
    settings.GENIFFY_SPACE ??= saved.GENIFFY_SPACE;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  return settings;
}
