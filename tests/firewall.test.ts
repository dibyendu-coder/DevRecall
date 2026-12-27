import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { legacyProfile, legacy } from './binding.js';
import { readConfig } from '../apps/api/config.js';
import { buildServer } from '../apps/api/server.js';
import { briefingMarkdown } from '../apps/cli/briefing.js';
import { Decision, FixResults } from '../apps/web/pages.js';
import { MemoryRecord, PROJECT, type RecordData } from '../packages/contracts/memory.js';
import { projectMemory } from '../packages/geniffy/index.js';
import { MemoryService } from '../packages/geniffy/service.js';
import { approaches, fixtureContext, problem } from '../packages/verification/fixture.js';
import { advise } from '../packages/verification/guidance.js';

const input = { projectId: PROJECT, problem, approach: approaches.attempt, context: fixtureContext() } as const;
let template: RecordData;
beforeAll(async () => {
  const draft = await new MemoryService(legacy).verify({ fixture: 'delay', approveTests: true });
  template = MemoryRecord.parse(draft.preview.record);
}, 20000);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Exercise the real scoped SDK and canonical source validation with only synthetic responses.
function scenario(count: number, dissentAt?: number) {
  const records = Array.from({ length: count }, (_, index) => {
    const record = structuredClone(template);
    record.provenance.recordId = 'record-' + index;
    if (index === dissentAt) {
      record.successfulFix = 'Use a different fallback';
      record.verification!.runs.at(-1)!.approach = record.successfulFix;
    }
    return MemoryRecord.parse(record);
  });
  const hits = records.map((record, i) => ({
    status: 'current', source: { id: 'source-' + i, labels: { app: 'devrecall', record: record.provenance.recordId } },
  }));
  const pages = records.map(record => ({ text: JSON.stringify(record), next: null as number | null }));
  const transport = vi.fn(async (url: string, init: RequestInit) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname === '/v1/me') return Response.json({ space: PROJECT, limited: true });
    if (pathname === '/v1/search') {
      expect(JSON.parse(String(init.body))).toMatchObject({ q: problem, labels: { app: 'devrecall' }, limit: 20 });
      return Response.json({ memories: hits });
    }
    if (pathname === '/v1/sources') {
      const external_id = searchParams.get('external_id')!;
      const id = external_id.replace('devrecall:record-', 'source-');
      return Response.json({ sources: [{ id, external_id, kind: 'note', status: 'learned' }] });
    }
    const match = pathname.match(/^\/v1\/sources\/source-(\d+)\/text$/);
    if (match) return Response.json(pages[Number(match[1])]);
    throw new Error('Unexpected provider operation');
  });
  vi.stubGlobal('fetch', transport);
  const provider = projectMemory('offline-test', legacy);
  const service = new MemoryService(legacy, provider);
  // Isolate the decision from this machine's receipt directory.
  const attestation = vi.spyOn(service.receipts, 'matches').mockReturnValue(true);
  return { service, provider, transport, hits, pages, records, attestation };
}

it('withholds every strong decision when the conflicting seventh source is outside the budget', async () => {
  const { service, transport } = scenario(7, 6);
  const result = await advise(service, input);
  expect(result).toMatchObject({ outcome: 'WARN', inspected: 6, candidates: 7, advisory: true,
    incomplete: true, truncated: true, conflict: false, search: { returned: 7, limitReached: false } });
  expect(result.coverage).toContain('6 of 7');
  expect(result.findings).toHaveLength(6);
  expect(result.fixes).toHaveLength(6);
  expect(result.findings.every(f => f.decision === 'WARN' && !f.alternative && f.evidence)).toBe(true);
  expect(result.fixes.every(f => !f.recommended && f.evidence)).toBe(true);
  expect(transport).toHaveBeenCalledTimes(20);
});

it.each([0, 2, 5])('surfaces conflicting alternatives at zero-based rank %i without picking a winner', async rank => {
  const { service } = scenario(6, rank);
  const result = await advise(service, input);
  expect(result).toMatchObject({ outcome: 'WARN', conflict: true, incomplete: false, truncated: false });
  expect(result.coverage).toContain('conflicts');
  expect(result.fixes[rank]).toMatchObject({ sourceId: 'source-' + rank, solution: 'Use a different fallback' });
  expect(result.fixes.every(f => !f.recommended)).toBe(true);
  expect(result.findings.every(f => !f.alternative && f.decision === 'WARN')).toBe(true);
  expect(await advise(service, { ...input, approach: undefined })).toMatchObject({ outcome: 'UNKNOWN', conflict: true });
});

it('treats a recorded failure of a successful fix as conflict even without an approach', async () => {
  const { service, records, pages } = scenario(2);
  const other = records[1];
  other.failedApproaches[0].approach = approaches.solution;
  other.verification!.runs[1].approach = approaches.solution;
  pages[1].text = JSON.stringify(MemoryRecord.parse(other));
  const result = await advise(service, { ...input, approach: undefined });
  expect(result).toMatchObject({ conflict: true, outcome: 'UNKNOWN' });
  expect(result.fixes).toHaveLength(2);
  expect(result.fixes.every(f => !f.recommended)).toBe(true);
});

it('keeps exact blocks on compatible inspected evidence and only warns for a related retry', async () => {
  const { service, attestation } = scenario(3);
  const result = await advise(service, input);
  expect(result).toMatchObject({ outcome: 'BLOCK', conflict: false, incomplete: false, inspected: 3 });
  expect(result.fixes.every(f => f.recommended)).toBe(true);
  expect(result.findings[0].alternative).toBe(approaches.solution);
  expect((await advise(service, { ...input, approach: 'Clamp negative delays before conversion' })).outcome).toBe('WARN');
  attestation.mockReturnValue(false);
  const untrusted = await advise(service, input);
  expect(untrusted.outcome).toBe('WARN');
  expect(untrusted.fixes.every(f => !f.recommended && f.status === 'reported')).toBe(true);
});

it.each([{ revision: 'a'.repeat(64) }, { dependencies: { node: 'other' } }, { environment: 'other' }])(
  'downgrades when the caller changes %j', async change => {
    const { service } = scenario(1);
    const result = await advise(service, { ...input, context: { ...input.context, ...change } });
    expect(result.outcome).toBe('WARN');
    expect(result.fixes[0]).toMatchObject({ recommended: false, status: 'stale' });
  });

it('keeps an empty scoped search distinct from incomplete and unavailable searches', async () => {
  const { service, transport } = scenario(0);
  expect(await advise(service, input)).toMatchObject({ outcome: 'NO_KNOWN_CONFLICT', incomplete: false, inspected: 0 });
  expect(transport).toHaveBeenCalledTimes(2);
  expect((await advise(service, { ...input, approach: undefined })).outcome).toBe('UNKNOWN');
});

it('reports unknown on budget overflow without a matching failure even when the observed fixes agree', async () => {
  const { service } = scenario(9);
  const result = await advise(service, { ...input, approach: 'Unrelated change' });
  expect(result).toMatchObject({ outcome: 'UNKNOWN', incomplete: true, inspected: 6, conflict: false });
  expect(result.fixes.every(f => !f.recommended)).toBe(true);
});

it('counts raw provider hits before deduplication and fetches each source once', async () => {
  const { service, hits, transport } = scenario(1);
  hits.push(hits[0]);
  expect(await advise(service, input)).toMatchObject({ outcome: 'BLOCK', inspected: 1, search: { returned: 2 } });
  expect(transport).toHaveBeenCalledTimes(5);
  while (hits.length < 20) hits.push(hits[0]);
  const result = await advise(service, input);
  expect(result).toMatchObject({ outcome: 'WARN', incomplete: true, truncated: false,
    inspected: 1, search: { limitReached: true, returned: 20 } });
  expect(result.fixes[0].recommended).toBe(false);
  expect(result.coverage).toContain('Provider search');
  expect(transport).toHaveBeenCalledTimes(10);
});

it('preserves evidence for provider clashes and invalid hit metadata', async () => {
  const { service, hits } = scenario(2);
  hits[1].status = 'clash';
  const clash = await advise(service, input);
  expect(clash).toMatchObject({ outcome: 'WARN', conflict: true,
    search: { conflicts: [{ sourceId: 'source-1', recordId: 'record-1' }] } });
  expect(clash.fixes.every(f => !f.recommended)).toBe(true);
  hits[1].source.labels.app = 'other';
  const invalid = await advise(service, input);
  expect(invalid).toMatchObject({ outcome: 'WARN', inspected: 1, incomplete: true, search: { invalid: 1 } });
  expect(invalid.findings[0].alternative).toBeUndefined();
});

it('flags conflicting record mappings, including a clash beyond the local read budget', async () => {
  const { service, hits } = scenario(7);
  hits[6].status = 'clash';
  const clash = await advise(service, input);
  expect(clash).toMatchObject({ outcome: 'WARN', conflict: true, incomplete: true,
    search: { conflicts: [{ recordId: 'record-6', sourceId: 'source-6' }] } });
  expect(briefingMarkdown(clash)).toContain('record-6 / source-6');
  expect(renderToStaticMarkup(createElement(Decision, { data: clash }))).toContain('source-6');
  hits[6].status = 'current';
  hits[6].source.labels.record = 'record-0';
  const result = await advise(service, input);
  expect(result).toMatchObject({ conflict: true, outcome: 'WARN' });
  expect(result.fixes.every(f => !f.recommended)).toBe(true);
});

it('keeps source timeouts separate from successful reads and incomplete processing', async () => {
  const { service, provider } = scenario(3);
  const get = provider.get;
  vi.spyOn(provider, 'get').mockImplementation(async id => {
    if (id === 'record-0') throw new DOMException('private-detail', 'TimeoutError');
    const source = await get(id);
    if (id === 'record-1') source.processing = 'waiting';
    return source;
  });
  const result = await advise(service, input);
  expect(result).toMatchObject({ inspected: 2, incomplete: true, outcome: 'WARN',
    failures: [{ recordId: 'record-0', code: 'PROVIDER_TIMEOUT' }] });
  expect(result.coverage).toContain('processing is incomplete');
  expect(result.fixes.every(f => !f.recommended)).toBe(true);
  expect(JSON.stringify(result)).not.toContain('private-detail');
});

it('retains a valid warning when another source is malformed, mismatched or paged', async () => {
  const { service, pages, hits, transport } = scenario(4);
  pages[1].text = '{';
  hits[2].source.id = 'unexpected';
  pages[3].next = 0;
  const result = await advise(service, input);
  expect(result).toMatchObject({ outcome: 'WARN', incomplete: true, inspected: 1, truncated: false });
  expect(result.fixes[0]).toMatchObject({ recommended: false, sourceId: 'source-0' });
  expect(result.failures).toHaveLength(3);
  expect(transport).toHaveBeenCalledTimes(14);
  pages[0].text = JSON.stringify({ unrelated: true });
  expect(await advise(service, input)).toMatchObject({ outcome: 'UNKNOWN', inspected: 0, fixes: [] });
});

it('sanitizes search failure and rejects malformed search envelopes', async () => {
  const { service, transport } = scenario(1);
  transport.mockRejectedValueOnce(new DOMException('private-detail', 'TimeoutError'));
  const timeout = await advise(service, input);
  expect(timeout).toMatchObject({ outcome: 'UNKNOWN', incomplete: true, reason: 'PROVIDER_TIMEOUT' });
  expect(JSON.stringify(timeout)).not.toContain('private-detail');
  transport.mockResolvedValueOnce(Response.json({ limited: true, space: PROJECT }))
    .mockResolvedValueOnce(Response.json({ memories: {} }));
  expect(await advise(service, input)).toMatchObject({ outcome: 'UNKNOWN', reason: 'INVALID_SEARCH' });
});

it('preserves incomplete outcomes in the API, rendered dashboard and CLI', async () => {
  const { service } = scenario(7, 6);
  const session = legacyProfile();
  const app = buildServer(readConfig({}, session.profile), false, service);
  try {
    const url = await app.listen({ host: '127.0.0.1', port: 0 });
    for (const route of ['check', 'advise', 'context', 'fixes']) {
      const noProposal = route === 'fixes' || route === 'context';
      const response = await app.inject({ method: 'POST', url: '/memory/' + route,
        headers: session.headers, payload: noProposal ? { ...input, approach: undefined } : input });
      expect(response.statusCode).toBe(200);
      const data = response.json();
      expect(data).toMatchObject({ outcome: noProposal ? 'UNKNOWN' : 'WARN', incomplete: true, inspected: 6 });
      if (route === 'check' || route === 'fixes') {
        const html = renderToStaticMarkup(createElement(route === 'check' ? Decision : FixResults, { data }));
        expect(html).toContain('Incomplete evidence');
        expect(html).not.toContain('Verified alternative');
        expect(html).toContain(route === 'check' ? 'WARN' : 'Historical only');
      }
    }
    const run = (args: string[]) => promisify(execFile)(process.execPath,
      ['--import', 'tsx', 'apps/cli/main.ts', ...args],
      { env: { ...session.env, DEVRECALL_API_URL: url }, timeout: 10000 });
    await expect(run(['check', '--fixture', 'delay', '--approach', input.approach])).rejects
      .toMatchObject({ code: 3, stdout: expect.stringContaining('"incomplete": true') });
    await expect(run(['fixes', '--fixture', 'delay', '--format', 'markdown'])).rejects
      .toMatchObject({ code: 4, stdout: expect.stringContaining('Incomplete evidence') });
  } finally {
    session.close();
    await app.close();
  }
}, 30000);
