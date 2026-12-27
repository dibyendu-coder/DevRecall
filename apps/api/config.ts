import type { Binding } from '../../packages/geniffy/bindings.js';
import { z } from 'zod';

const environment = z.object({
  HOST: z.enum(['127.0.0.1', '::1']).default('127.0.0.1'),
  PORT: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(65535)).default(3001),
  GENIFFY_SPACE: z.string().trim().regex(/^(?:|[A-Za-z0-9_-]{1,100})$/).default(''),
  GENIFFY_API_KEY: z.string().trim().default(''),
});

export function readConfig(env: NodeJS.ProcessEnv, binding?: Binding,
  guard?: { current(): boolean; containsSecret(value: string): boolean }) {
  const result = environment.safeParse(env);
  if (!result.success) {
    const fields = result.error.issues.map(issue => issue.path.join('.'));
    throw new Error('Invalid environment fields: ' + fields.join(', '));
  }
  const config = result.data;
  return {
    binding, guard, host: config.HOST, port: config.PORT,
    credentialsConfigured: Boolean(config.GENIFFY_API_KEY),
    projectSpaceConfigured: Boolean(config.GENIFFY_SPACE),
  };
}
