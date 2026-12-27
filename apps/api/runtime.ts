import { homedir } from 'node:os';
import { resolveBinding } from '../../packages/geniffy/bindings.js';
import { readMemorySettings } from '../../packages/geniffy/location.js';
import { projectMemory } from '../../packages/geniffy/index.js';
import { MemoryService } from '../../packages/geniffy/service.js';
import { Receipts } from '../../packages/verification/receipts.js';
import { readConfig } from './config.js';

export function runtime(env: NodeJS.ProcessEnv, cwd = process.cwd(), home = homedir()) {
  const binding = resolveBinding(cwd, home);
  if (!binding) throw Error('PROJECT_UNBOUND');
  const { identity } = binding;
  const settings = readMemorySettings(env, home);
  const config = readConfig(settings, binding);
  const key = settings.GENIFFY_API_KEY?.trim();
  const space = settings.GENIFFY_SPACE;
  if ((space || key) && (space !== identity.space || !key)) throw Error('CREDENTIAL_SCOPE_MISMATCH');
  const provider = key ? projectMemory(key, identity, new Receipts(identity.projectId, home)) : undefined;
  const service = new MemoryService(identity, provider, home);
  return { config, service, allowWrites: settings.DEVRECALL_ALLOW_WRITES === 'true' };
}
