import { readMemorySettings } from '../../packages/geniffy/location.js';
import { PROJECT } from '../../packages/contracts/memory.js';
import { projectMemory } from '../../packages/geniffy/index.js';
import { MemoryService } from '../../packages/geniffy/service.js';
import { readConfig } from './config.js';

export function runtime(env: NodeJS.ProcessEnv) {
  const settings = readMemorySettings(env);
  const config = readConfig(settings);
  const key = settings.GENIFFY_API_KEY?.trim();
  if (key && settings.GENIFFY_SPACE !== PROJECT) throw new Error('Invalid project scope');
  const service = new MemoryService(key ? projectMemory(key, PROJECT) : undefined);
  return { config, service, allowWrites: settings.DEVRECALL_ALLOW_WRITES === 'true' };
}
