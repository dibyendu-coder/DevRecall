import { homedir } from 'node:os';
import { localMemory } from '../../packages/memory/local.js';
import { activeBinding, isCurrent, resolveProject } from '../../packages/geniffy/bindings.js';
import { credentialFor } from '../../packages/geniffy/credentials.js';
import { projectMemory } from '../../packages/geniffy/index.js';
import { MemoryService } from '../../packages/geniffy/service.js';
import { Receipts } from '../../packages/verification/receipts.js';
import { readConfig } from './config.js';

export function runtime(env: NodeJS.ProcessEnv, cwd = process.cwd(), home = homedir()) {
  const project = resolveProject(cwd, home);
  if (!project) throw Error('PROJECT_UNBOUND');
  if (project.provider.kind === 'none') throw Error('PROVIDER_DISABLED');
  const binding = activeBinding(project);
  const { identity } = binding;
  const key = project.provider.kind === 'local' ? undefined : credentialFor(project, env, home).key;
  const config = readConfig({ HOST: env.HOST, PORT: env.PORT, GENIFFY_API_KEY: key, GENIFFY_SPACE: identity.space }, binding, {
    current: () => isCurrent(project, home),
    containsSecret: value => Boolean(key && value.includes(key)) || value.includes(binding.capability),
  });
  const provider = project.provider.kind === 'local' ? localMemory(project, home)
    : key && identity.space ? projectMemory(key, { projectId: identity.projectId, space: identity.space },
      new Receipts(identity.projectId, home)) : undefined;
  const service = new MemoryService(identity, provider, home);
  return { config, service, allowWrites: env.DEVRECALL_ALLOW_WRITES === 'true' };
}
