import { closeSync, openSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { NotFoundError } from 'geniffy';
import { PROJECT } from '../../packages/contracts/memory.js';
import { checkIsolation, clientFor, MemoryError } from '../../packages/geniffy/client.js';

const marker = {
  externalId: 'devrecall:provision:v1',
  text: 'Synthetic DevRecall provisioning check for devrecall_project. No engineering evidence.',
};

export async function provisionKey(input: string, target: 'app' | 'codex' | 'opencode', folder: string) {
  const owner = clientFor(input);
  const identity = await owner.me();
  if (identity.space !== null || ('limited' in identity && identity.limited !== false)) {
    throw new MemoryError(403, 'ACCOUNT_KEY_REQUIRED');
  }
  const mem = owner.space(PROJECT);
  const name = 'DevRecall ' + target;
  const file = join(folder, target + '.env');
  const fd = openSync(file, 'wx', 0o600);
  let created: number | undefined;
  let saved = false;
  try {
    let source;
    try {
      source = await mem.sources.get({ externalId: marker.externalId });
    } catch (error) {
      if (!(error instanceof NotFoundError) || target !== 'app') throw error;
      source = await mem.memories.add(marker);
    }
    if (!source.id || source.external_id !== marker.externalId ||
        !['reading', 'waiting', 'learned'].includes(source.status) ||
        (await mem.sources.text(source.id)).trim() !== marker.text) {
      throw new MemoryError(409, 'MARKER_UNCONFIRMED');
    }
    if ((await mem.keys.list()).some(key => key.name === name)) {
      throw new MemoryError(409, 'KEY_ALREADY_EXISTS');
    }
    const result = await mem.keys.create({ name });
    if (!Number.isSafeInteger(result.id)) throw new MemoryError(502, 'UNKNOWN_KEY_ID');
    created = result.id;
    if (!result.key || result.space !== PROJECT || !/^[A-Za-z0-9_-]+$/.test(result.key)) {
      throw new MemoryError(502, 'INVALID_KEY_RESPONSE');
    }
    const restricted = clientFor(result.key);
    await checkIsolation(restricted);
    const recovered = await restricted.space(PROJECT).sources.text(source.id);
    if (recovered.trim() !== marker.text) throw new MemoryError(403, 'RESTRICTED_READ_FAILED');
    writeFileSync(fd, 'GENIFFY_SPACE=' + PROJECT + '\nGENIFFY_API_KEY=' + result.key + '\n', { flush: true });
    saved = true;
    return source.status;
  } finally {
    try {
      closeSync(fd);
      if (!saved) unlinkSync(file);
    } finally {
      if (!saved && created !== undefined) await mem.keys.revoke(created);
    }
  }
}
