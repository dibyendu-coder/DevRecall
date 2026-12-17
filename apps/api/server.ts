import Fastify from 'fastify';
import { Health } from '../../packages/contracts/index.js';
import type { readConfig } from './config.js';
import { MemoryService } from '../../packages/geniffy/service.js';
import { memoryRoutes } from './memory.js';

export function buildServer(config: ReturnType<typeof readConfig>, logger = false,
  service = new MemoryService(), allowWrites = false) {
  const app = Fastify({
    bodyLimit: 32000, requestTimeout: 15000, requestIdHeader: false,
    logger: logger ? { level: 'info' } : false,
    logController: new Fastify.LogController({ disableRequestLogging: true }),
    ajv: { customOptions: { removeAdditional: false } },
  });

  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('cache-control', 'no-store').header('x-content-type-options', 'nosniff');
    return payload;
  });
  app.setErrorHandler((error, request, reply) => {
    const candidate = typeof error === 'object' && error !== null && 'statusCode' in error
      ? error.statusCode : undefined;
    const status = typeof candidate === 'number' && Number.isInteger(candidate) &&
      candidate >= 400 && candidate <= 599 ? candidate : 500;
    if (status >= 500) request.log.error({ requestId: request.id }, 'Request failed');
    const code = status >= 500 ? 'INTERNAL_ERROR' : 'INVALID_REQUEST';
    return reply.code(status).send({ error: { code, requestId: request.id } });
  });
  app.setNotFoundHandler((request, reply) =>
    reply.code(404).send({ error: { code: 'NOT_FOUND', requestId: request.id } }));

  app.get('/health', {
    schema: { querystring: { type: 'object', additionalProperties: false, properties: {} } },
  }, async () => Health.parse({
    status: 'ok',
    geniffy: {
      credentialsConfigured: config.credentialsConfigured,
      projectSpaceConfigured: config.projectSpaceConfigured,
      connectivity: 'unverified',
    },
  }));

  app.register(async api => memoryRoutes(api, config.host, service, allowWrites), { prefix: '/memory' });
  return app;
}
