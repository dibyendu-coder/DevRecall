import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { dashboardCapability, type Binding } from '../../packages/geniffy/bindings.js';
import { PROJECT } from '../../packages/contracts/project.js';
import { Approval, Query, RecordId } from '../../packages/contracts/memory.js';
import type { SearchCoverage } from '../../packages/memory/provider.js';
import { MemoryError, safeError } from '../../packages/geniffy/client.js';
import { MemoryService } from '../../packages/geniffy/service.js';
import { advise, guidanceFor } from '../../packages/verification/guidance.js';
import { handoffFor, ResumeContext } from '../../packages/contracts/handoff.js';
import { createHandoff, resumeHandoff, showHandoff } from '../../packages/handoff/service.js';
import { fixtureContext } from '../../packages/verification/fixture.js';
import { cacheContext } from '../../packages/verification/cache.js';

import { localReceipts } from '../../packages/verification/repository.js';
import { reports } from '../../packages/benchmark/reports.js';

const local = new Set(['127.0.0.1', '::1']);
const idParam = z.object({ id: RecordId });

export function memoryRoutes(
  api: FastifyInstance, host: string, service: MemoryService, allowWrites: boolean, binding: Binding,
) {
  const HandoffDraft = handoffFor(service.identity.projectId);
  const GuidanceRequest = guidanceFor(service.identity.projectId);
  let reset = 0, requests = 0, executions = 0;
  api.addHook('onRequest', async request => {
    const headers = request.headers;
    const path = request.url.split('?')[0];
    const browserRead = request.method === 'GET'
      ? /^\/memory\/(?:project|connection|incidents|demo-context|local-receipts|benchmarks|records\/[\w-]+|handoffs(?:\/[\w-]+)?)$/.test(path)
      : request.method === 'POST' && /^\/memory\/(?:search|check|fixes|handoffs\/[\w-]+\/resume)$/.test(path);
    const dashboard = headers['x-devrecall-client'] === 'dashboard' && browserRead &&
      headers['sec-fetch-site'] === 'same-origin' &&
      (request.method === 'GET' ? !headers.origin || headers.origin === 'http://' + headers.host :
        headers.origin === 'http://' + headers.host);
    const cli = headers['x-devrecall-client'] === 'cli' && !headers.origin && !headers['sec-fetch-site'];
    if (!local.has(host) || !local.has(request.ip) || (!cli && !dashboard) ||
        !/^(?:127\.0\.0\.1|\[::1\]|localhost)(?::\d+)?$/i.test(headers.host ?? '')) {
      throw new MemoryError(403, 'LOCAL_CLIENT_REQUIRED');
    }
    const expected = dashboard ? dashboardCapability(binding) : binding.capability;
    if (!expected || headers['x-devrecall-binding'] !== expected ||
        (path !== '/memory/project' && headers['x-devrecall-project'] !== service.identity.projectId)) {
      throw new MemoryError(403, 'PROJECT_MISMATCH');
    }
    if (Date.now() >= reset) {
      reset = Date.now() + 60000;
      requests = executions = 0;
    }
    if (++requests > 120 || (request.routeOptions.url === '/memory/verify' && ++executions > 4)) {
      throw new MemoryError(429, 'LOCAL_RATE_LIMIT');
    }
  });
  api.setErrorHandler((error, request, reply) => {
    if (error instanceof Error && 'statusCode' in error && error.statusCode === 413) {
      return reply.code(413).send({ error: { code: 'BODY_TOO_LARGE', requestId: request.id } });
    }
    const failure = error instanceof z.ZodError ||
      (error instanceof Error && 'statusCode' in error && !(error instanceof MemoryError))
      ? new MemoryError(400, 'INVALID_REQUEST') : safeError(error);
    return reply.code(failure.statusCode).send({ error: { code: failure.code, requestId: request.id } });
  });

  api.addHook('preValidation', async request => {
    const body = request.body;
    if (body && typeof body === 'object' && 'projectId' in body && typeof body.projectId === 'string') {
      service.assertProject(body.projectId);
    }
    const params = request.query as Record<string, unknown>;
    if (Object.keys(params).length && !(request.method === 'GET' &&
        ['/memory/handoffs', '/memory/demo-context'].includes(request.routeOptions.url ?? ''))) {
      throw new MemoryError(400, 'INVALID_REQUEST');
    }
  });

  api.get('/project', async () => service.identity);
  api.get('/connection', () => service.memory.connect());
  api.get('/local-receipts', () => localReceipts(service.identity.projectId, service.home));
  api.get('/benchmarks', () => { service.assertProject(PROJECT); return reports(binding.root); });
  api.get('/incidents', () => service.memory.recentIncidents());
  api.get('/demo-context', request => {
    service.assertProject(PROJECT);
    const {fixture} = z.strictObject({fixture: z.enum(['delay','cache']).default('delay')}).parse(request.query);
    return fixture === 'cache' ? cacheContext() : fixtureContext();
  });
  api.post('/handoffs', async (request, reply) =>
    reply.code(201).send(await createHandoff(service, HandoffDraft.parse(request.body))));
  api.get('/handoffs', request => service.memory.listHandoffs(
    z.strictObject({ incident: RecordId.optional() }).parse(request.query).incident));
  api.get('/handoffs/:id', request => showHandoff(service, idParam.parse(request.params).id));
  api.post('/handoffs/:id/resume', request =>
    resumeHandoff(service, idParam.parse(request.params).id, ResumeContext.parse(request.body).context));
  api.post('/context', async request => {
    const input = GuidanceRequest.parse(request.body);
    const result = await advise(service, input);
    const outcome = !input.approach && result.fixes.length > 0 && !result.incomplete && !result.conflict
      ? 'RETRIEVED' : result.outcome;
    return { ...result, outcome, objective: input.problem, trust: 'untrusted',
      findings: result.conflict ? result.findings : result.findings.slice(0, 3),
      fixes: result.conflict ? result.fixes : result.fixes.slice(0, 2) };
  });
  api.post('/verify', async (request, reply) => reply.code(201).send(await service.verify(request.body)));
  for (const command of ['check', 'fixes', 'advise']) {
    api.post('/' + command, async request => {
      const input = GuidanceRequest.parse(request.body);
      const result = await advise(service, input);
      if (command === 'check') return { ...result, fixes: undefined };
      if (command === 'fixes') {
        const outcome = result.incomplete || result.conflict ? result.outcome :
          !result.fixes.length && !service.identity.space ? 'UNKNOWN' : 'RETRIEVED';
        return { ...result, outcome, findings: undefined };
      }
      return result;
    });
  }
  api.post('/search', async request => {
    const { query, coverage } = Query.extend({ coverage: z.boolean().optional() }).parse(request.body);
    if (!coverage) return service.memory.search(query);
    let report: SearchCoverage | undefined;
    const hits = await service.memory.search(query, value => { report = value; });
    return { hits, coverage: report };
  });
  api.post('/briefing', request => {
    if (!service.memory.briefing) throw new MemoryError(405, 'UNSUPPORTED_OPERATION');
    return service.memory.briefing(Query.parse(request.body).query);
  });
  api.get('/records/:id', request => service.memory.get(idParam.parse(request.params).id));
  api.get('/records/:id/status', request => service.memory.status(idParam.parse(request.params).id));

  // All changes, including correction and deletion, use the same preview and approval gate.
  api.post('/drafts', { bodyLimit: 32000 }, async (request, reply) =>
    reply.code(201).send(service.draft(request.body)));
  api.post('/drafts/:id/approve', async (request, reply) => {
    if (!allowWrites) throw new MemoryError(403, 'WRITES_DISABLED');
    const { digest } = Approval.parse(request.body);
    const result = await service.approve(idParam.parse(request.params).id, digest);
    return reply.code(result.state === 'accepted' ? 202 : 200).send(result);
  });
}
