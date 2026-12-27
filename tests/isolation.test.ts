import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { runtime } from '../apps/api/runtime.js';
import { buildServer } from '../apps/api/server.js';
import { clientHeaders, syntheticIncident } from '../apps/cli/memory.js';
import { MemoryRecord, recordFor, PROJECT } from '../packages/contracts/memory.js';
import { bindProject, resolveBinding, dashboardCapability, type Binding } from '../packages/geniffy/bindings.js';
import { projectMemory } from '../packages/geniffy/index.js';
import { MemoryService } from '../packages/geniffy/service.js';
import { advise } from '../packages/verification/guidance.js';
import { Receipts } from '../packages/verification/receipts.js';
import { localReceipts, verifyRepository } from '../packages/verification/repository.js';
import { legacy } from './binding.js';

const scratch = mkdtempSync(join(tmpdir(), 'devrecall projects '));
const home = join(scratch, 'private');
const alpha = { projectId: 'alpha', space: 'space_one' };
const beta = { projectId: 'beta', space: 'space_two' };
const a = join(scratch, '東京 A', 'same');
const b = join(scratch, 'B', 'same');
const nested = join(a, 'src', 'deep dir');
const other = join(a, 'separate');
let first: Binding, second: Binding;
function init(root: string) {
  mkdirSync(root, { recursive: true });
  execFileSync('git', ['init', '-q', root], { windowsHide: true });
}
beforeAll(() => {
  for (const root of [a, b, other]) init(root);
  mkdirSync(nested, { recursive: true });
  first = bindProject(alpha, a, home);
  second = bindProject(beta, b, home);
}, 20000);
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

it('resolves independent same-name worktrees from Unicode and nested paths on every switch', () => {
  vi.stubEnv('GIT_DIR', join(b, '.git'));
  vi.stubEnv('GIT_WORK_TREE', b);
  expect([nested, b, a].map(dir => resolveBinding(dir, home)?.identity)).toEqual([alpha, beta, alpha]);
  expect(first.capability === second.capability).toBe(false);
});

it('does not inherit a parent binding, repository config, credentials or legacy defaults', () => {
  writeFileSync(join(other, '.env'), 'GENIFFY_SPACE=devrecall_project\nGENIFFY_API_KEY=offline');
  mkdirSync(join(other, '.devrecall'));
  writeFileSync(join(other, '.devrecall', 'projects.json'), '{}');
  expect(resolveBinding(other, home)).toBeUndefined();
  expect(resolveBinding(scratch, home)).toBeUndefined();
  expect(resolveBinding(a, join(scratch, 'empty'))).toBeUndefined();
  expect(() => runtime({ GENIFFY_SPACE: PROJECT, GENIFFY_API_KEY: 'offline' }, other, home))
    .toThrow('PROJECT_UNBOUND');
  expect(() => bindProject(legacy, scratch, home)).toThrow('GIT_WORKTREE_REQUIRED');
});

it('rejects duplicate paths, IDs, case variants of spaces and invalid bindings without overwriting', () => {
  const file = join(home, '.devrecall', 'projects.json');
  const original = readFileSync(file, 'utf8');
  expect(() => bindProject({ projectId: 'fresh', space: 'fresh' }, a, home)).toThrow();
  for (const identity of [
    { projectId: 'alpha', space: 'unique' }, { projectId: 'unique', space: 'SPACE_TWO' },
    { projectId: '../evil', space: 'unique' }, { projectId: 'aux', space: 'unique' },
    { projectId: PROJECT, space: 'unique' }, { projectId: 'unique', space: PROJECT },
    { projectId: 'fresh', space: 'unique', keyFile: 'other' },
  ]) expect(() => bindProject(identity, other, home)).toThrow();
  expect(readFileSync(file, 'utf8') === original).toBe(true);
}, 15000);

it('fails closed on malformed, ambiguous, stale or credential-selecting registry data', () => {
  const profile = join(scratch, 'corrupt');
  const file = join(profile, '.devrecall', 'projects.json');
  mkdirSync(dirname(file), { recursive: true });
  const state = { version: 1, bindings: [first, second] };
  for (const data of ['{', 'null', JSON.stringify(state).replace('"version":1', '"version":2,"version":1'),
    ...[[first, first], [{ ...first, worktree: '1:2:3' }], [{ ...first, key: 'offline' }],
      [first, { ...second, capability: first.capability }]].map(bindings =>
      JSON.stringify({ version: 1, bindings }, null, 2) + '\n')]) {
    writeFileSync(file, data, { mode: 0o600 });
    expect(() => resolveBinding(a, profile)).toThrow();
  }
});

it('never splices a profile key into an environment override and rejects mismatched spaces', () => {
  const profile = join(scratch, 'settings');
  bindProject(alpha, a, profile);
  const file = join(profile, '.devrecall', 'app.env');
  writeFileSync(file, 'GENIFFY_SPACE=space_two\nGENIFFY_API_KEY=synthetic', { mode: 0o600 });
  expect(runtime({}, a, profile).service.provider).toBeUndefined();
  for (const env of [{ DEVRECALL_USE_LEGACY_APP_ENV: 'true' }, { GENIFFY_API_KEY: 'synthetic' }, { GENIFFY_SPACE: alpha.space }]) {
    expect(() => runtime(env, a, profile)).toThrow('CREDENTIAL_SCOPE_MISMATCH');
  }
  const bound = runtime({ GENIFFY_API_KEY: 'synthetic', GENIFFY_SPACE: alpha.space }, a, profile);
  expect(bound.service.identity).toEqual(alpha);
  expect(() => new MemoryService(beta, bound.service.provider)).toThrow('PROJECT_MISMATCH');
  writeFileSync(file, 'GENIFFY_SPACE=one\nGENIFFY_SPACE=two');
  expect(() => runtime({ DEVRECALL_USE_LEGACY_APP_ENV: 'true' }, a, profile)).toThrow('INVALID_CREDENTIAL_FILE');
});

it('pins all memory routes to server identity before any provider access', async () => {
  const transport = vi.fn();
  vi.stubGlobal('fetch', transport);
  const { config, service } = runtime({ GENIFFY_API_KEY: 'synthetic', GENIFFY_SPACE: alpha.space }, a, home);
  const api = buildServer(config, false, service);
  const headers = clientHeaders(first);
  try {
    for (const spoof of [clientHeaders(second), { ...headers, 'x-devrecall-project': beta.projectId },
      { ...clientHeaders(second), 'x-devrecall-project': alpha.projectId }, { 'x-devrecall-client': 'cli' }]) {
      expect((await api.inject({ url: '/memory/records/record-id', headers: spoof })).statusCode).toBe(403);
    }
    for (const command of ['advise', 'context', 'fixes', 'check']) {
      const result = await api.inject({ method: 'POST', url: '/memory/' + command, headers,
        payload: { projectId: beta.projectId, problem: 'timeout' } });
      expect(result.statusCode).toBe(403);
    }
    for (const path of ['demo-context', 'benchmarks', 'incidents?projectId=beta']) {
      expect((await api.inject({ url: '/memory/' + path, headers })).statusCode).toBeGreaterThanOrEqual(400);
    }
    const dashboard = { ...headers, 'x-devrecall-client': 'dashboard', 'sec-fetch-site': 'same-origin',
      'x-devrecall-binding': dashboardCapability(first) };
    expect((await api.inject({ url: '/memory/project', headers: dashboard })).json()).toEqual(alpha);
    expect((await api.inject({ url: '/memory/incidents', headers: { ...dashboard,
      'x-devrecall-project': beta.projectId } })).statusCode).toBe(403);
    expect((await api.inject({ url: '/memory/connection', headers: { ...headers,
      'x-devrecall-binding': dashboardCapability(first) } })).statusCode).toBe(403);
    expect(transport).not.toHaveBeenCalled();
  } finally { await api.close(); }
});

function record(projectId: string) {
  const item = syntheticIncident();
  item.provenance.projectId = projectId;
  item.provenance.recordId = 'same-record';
  item.description = 'Observation for ' + projectId;
  return item;
}

it('keeps canonical legacy records readable only with their original exact provenance', () => {
  const original = record(PROJECT);
  expect(MemoryRecord.parse(original)).toEqual(original);
  expect(recordFor(alpha.projectId).safeParse(original).success).toBe(false);
  expect(MemoryRecord.safeParse(record(alpha.projectId)).success).toBe(false);
  expect(recordFor(alpha.projectId).safeParse({ ...record(alpha.projectId), extra: true }).success).toBe(false);
});

it('isolates pending approvals, handoff requests and receipt namespaces', async () => {
  const left = new MemoryService(alpha, undefined, home);
  const right = new MemoryService(beta, undefined, home);
  const draft = left.draft({ action: 'create', record: record('alpha') });
  expect(() => right.draft(draft.preview)).toThrow();
  expect(() => right.draft({ action: 'create', record: record('alpha') })).toThrow();
  await expect(right.approve(draft.draftId, draft.digest)).rejects.toThrow('DRAFT_UNAVAILABLE');
  await expect(left.verify({ fixture: 'delay', approveTests: true })).rejects.toThrow('PROJECT_MISMATCH');
  expect(() => projectMemory('offline', alpha, new Receipts('beta', home))).toThrow('INVALID_PROJECT');
  const { config } = runtime({}, b, home);
  const api = buildServer(config, false, right);
  try {
    const result = await api.inject({ url: '/memory/handoffs', method: 'POST', headers: clientHeaders(second),
      payload: { projectId: 'alpha', incidentId: 'same-record', agent: { client: 'cli', sessionId: 'one' },
        objective: 'continue', nextAction: 'review', completed: [], remaining: [], blockers: [], constraints: [], risks: [] } });
    expect(result.statusCode).toBe(403);
  } finally { await api.close(); }
});

it('does not trust copied execution evidence even when both projects use the same record ID', async () => {
  const draft = await new MemoryService(legacy, undefined, home).verify({ fixture: 'delay', approveTests: true });
  const evidence = MemoryRecord.parse(draft.preview.record);
  evidence.provenance.projectId = 'beta';
  const left = new Receipts('alpha', home), right = new Receipts('beta', home);
  right.attest(evidence);
  expect(right.matches(evidence)).toBe(true);
  expect(left.matches(evidence)).toBe(false);
  expect(() => left.attest(evidence)).toThrow('PROJECT_MISMATCH');
  evidence.provenance.projectId = 'alpha';
  expect(left.matches(evidence)).toBe(false);
  const fixture = 'benchmarks/fixtures/boundary';
  for (const root of [a, b]) {
    copyFileSync(join(fixture, 'cases.mjs'), join(root, 'cases.mjs'));
    copyFileSync(join(fixture, root === a ? 'base.mjs' : 'fixed.mjs'), join(root, 'subject.mjs'));
  }
  const result = await verifyRepository({ baseRoot: a, root: b, source: 'subject.mjs', test: 'cases.mjs',
    runner: 'node', approveTests: true, saveReceipt: true }, 'beta', home);
  expect(await localReceipts('alpha', home)).toEqual([]);
  expect(await localReceipts('beta', home)).toEqual([result]);
  const folder = join(home, '.devrecall', 'repository-receipts');
  const name = result.digest + '.json';
  mkdirSync(join(folder, 'alpha'));
  copyFileSync(join(folder, 'beta', name), join(folder, 'alpha', name));
  await expect(localReceipts('alpha', home)).rejects.toThrow('PROJECT_MISMATCH');
}, 20000);

// Real SDK, synthetic responses. No network access or assertions about live authorization.
function mockSpaces() {
  const left = projectMemory('test-alpha', alpha, new Receipts('alpha', home));
  const right = projectMemory('test-beta', beta, new Receipts('beta', home));
  const state = { foreignLabel: false, foreignBody: false, wrongIdentity: false, outage: false };
  const calls: string[] = [];
  const transport = vi.fn(async (url: string, init: RequestInit) => {
    const headers = new Headers(init.headers);
    const { pathname } = new URL(url);
    const own = headers.get('authorization') === 'Bearer test-alpha' ? alpha : beta;
    expect(headers.get('x-geniffy-space')).toBe(own.space);
    calls.push(pathname);
    if (state.outage) throw new Error('private-provider-error');
    if (pathname === '/v1/me') return Response.json({ limited: true, space: state.wrongIdentity ? beta.space : own.space });
    const labels = { app: 'devrecall', kind: 'synthetic', project: state.foreignLabel ? 'beta' : own.projectId,
      record: 'same-record' };
    const source = { labels, id: 'source-one', kind: 'note', external_id: 'devrecall:same-record', status: 'learned' };
    if (pathname === '/v1/sources') return Response.json({ sources: [source] });
    if (pathname === '/v1/sources/source-one/text') {
      const item = record(state.foreignBody ? 'beta' : own.projectId);
      item.approval = 'approved';
      return Response.json({ text: JSON.stringify(recordFor(item.provenance.projectId).parse(item)), next: null });
    }
    if (pathname === '/v1/search') {
      expect(JSON.parse(String(init.body)).labels).toEqual({ app: 'devrecall', project: own.projectId });
      return Response.json({ memories: [{ source, status: 'current' }] });
    }
    throw Error('UNEXPECTED_OPERATION');
  });
  vi.stubGlobal('fetch', transport);
  return { left, right, state, calls };
}

it('keeps overlapping record and source IDs independent during concurrent SDK calls', async () => {
  const { left, right } = mockSpaces();
  const records = await Promise.all([left, right, right, left].map(provider => provider.get('same-record')));
  expect(records.map(r => r.record.description)).toEqual(['Observation for alpha', 'Observation for beta',
    'Observation for beta', 'Observation for alpha']);
  expect((await Promise.all([left.search('timeout'), right.search('timeout')])).map(hits => hits.length)).toEqual([1, 1]);
});

it('rejects a wrong restricted identity before any source read and recovers after outage', async () => {
  const { left, state, calls } = mockSpaces();
  state.wrongIdentity = true;
  await expect(left.get('same-record')).rejects.toThrow('RESTRICTED_PROJECT_KEY_REQUIRED');
  expect(calls).toEqual(['/v1/me']);
  state.wrongIdentity = false;
  state.outage = true;
  const result = await advise(new MemoryService(alpha, left), { projectId: 'alpha', problem: 'timeout', context: {} });
  expect(result).toMatchObject({ outcome: 'UNKNOWN', incomplete: true, fixes: [] });
  expect(JSON.stringify(result)).not.toContain('private-provider-error');
  state.outage = false;
  expect((await left.get('same-record')).record.provenance.projectId).toBe('alpha');
});

it('rejects foreign source labels, search results, canonical bodies and outgoing records', async () => {
  const { left, state, calls } = mockSpaces();
  await expect(left.saveApproved({ ...record('beta'), approval: 'approved' })).rejects.toThrow();
  expect(calls).toHaveLength(0);
  state.foreignLabel = true;
  await expect(left.status('same-record')).rejects.toThrow('INVALID_SOURCE');
  await expect(left.recentIncidents()).rejects.toThrow('INVALID_SOURCE_INDEX');
  await expect(left.search('timeout')).rejects.toThrow('INVALID_SEARCH');
  const query = { projectId: 'alpha', problem: 'timeout', approach: 'backoff', context: {} };
  const service = new MemoryService(alpha, left);
  expect(await advise(service, query)).toMatchObject({ outcome: 'UNKNOWN', incomplete: true, inspected: 0 });
  state.foreignLabel = false;
  state.foreignBody = true;
  await expect(left.get('same-record')).rejects.toThrow('INVALID_SOURCE');
  expect(await advise(service, query)).toMatchObject({ outcome: 'UNKNOWN', incomplete: true, inspected: 0 });
});
