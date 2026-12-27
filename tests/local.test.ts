import { beforeAll, afterAll, afterEach, expect, it, vi } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { initialize, dashboardCapability, isCurrent } from '../packages/geniffy/bindings.js';
import { credentialFor } from '../packages/geniffy/credentials.js';
import { projectMemory } from '../packages/geniffy/index.js';
import { MemoryService } from '../packages/geniffy/service.js';
import { localMemory, archiveLimit } from '../packages/memory/local.js';
import type { ProjectMemory, SearchCoverage } from '../packages/memory/provider.js';
import { syntheticIncident } from '../apps/cli/memory.js';
import { runtime } from '../apps/api/runtime.js';
import { buildServer } from '../apps/api/server.js';
import { advise } from '../packages/verification/guidance.js';
import { fixtureContext, approaches, problem } from '../packages/verification/fixture.js';
import { createHandoff, resumeHandoff } from '../packages/handoff/service.js';
import { recordFor, type RecordData } from '../packages/contracts/memory.js';

const temp = realpathSync.native(tmpdir());
const scratch = realpathSync.native(mkdtempSync(join(temp, 'dr-sqlite-')));
if (dirname(scratch) !== temp) throw Error('Unsafe temporary path');
const a = join(scratch, 'a', 'same'), b = join(scratch, 'b', 'same');
const profile = () => mkdtempSync(join(scratch, 'profile-'));
const local = { kind: 'local' } as const;
const handles = new Set<ReturnType<typeof localMemory>>();
const path = (home: string) => join(home, '.devrecall', 'memory', 'alpha.sqlite');
const request = { projectId: 'alpha', problem, approach: approaches.attempt, context: fixtureContext() };

beforeAll(() => {
  for (const dir of [a,b]) {
    mkdirSync(dir, { recursive: true });
    if (realpathSync.native(dir) !== dir || dirname(dirname(dir)) !== scratch) throw Error('Unsafe repository');
    execFileSync('git', ['init', '-q', dir], { cwd: scratch, windowsHide: true });
  }
});
afterEach(() => {
  for (const memory of handles) memory.close();
  handles.clear();
  vi.unstubAllGlobals();
});
afterAll(() => {
  if (realpathSync.native(scratch) === scratch && dirname(scratch) === temp) rmSync(scratch, { recursive: true, force: true, maxRetries: 3 });
});

function session(home = profile(), root = a, projectId = 'alpha') {
  const project = initialize(projectId, local, root, home);
  const memory = localMemory(project, home);
  handles.add(memory);
  const service = new MemoryService(memory.identity, memory, home);
  return { home, project, memory, service, close() { memory.close(); handles.delete(memory); } };
}

function incident(id = 'incident-001', projectId = 'alpha') {
  const sample = syntheticIncident();
  return recordFor(projectId).parse({
    ...sample, kind: 'engineering', description: problem, approval: 'approved', context: fixtureContext(),
    handoff: undefined, evidence: [], successfulFix: undefined,
    provenance: { ...sample.provenance, projectId, recordId: id, baseRevision: fixtureContext().revision },
    failedApproaches: [{ ...sample.failedApproaches[0], approach: approaches.attempt }],
  });
}

async function controlled(service: MemoryService) {
  const preview = await service.verify({ fixture: 'delay', approveTests: true });
  await service.approve(preview.draftId, preview.digest);
  return preview.preview.record as RecordData;
}

it('boots local without credentials or traffic and serves only read-only dashboard routes', async () => {
  const { home, project } = session();
  const fetch = vi.fn(() => { throw Error('Network disabled'); });
  vi.stubGlobal('fetch', fetch);
  expect(credentialFor(project, { GENIFFY_SPACE: 'wrong' }, home)).toEqual({ source: 'disabled' });
  const { config, service } = runtime({ GENIFFY_SPACE: 'wrong' }, a, home);
  const app = buildServer(config, false, service);
  const headers = { host: 'localhost', 'x-devrecall-client': 'dashboard', 'sec-fetch-site': 'same-origin',
    'x-devrecall-project': 'alpha', 'x-devrecall-binding': dashboardCapability(config.binding!) };
  try {
    expect((await app.inject({ url: '/memory/project', headers })).json()).toEqual({ projectId: 'alpha', provider: 'local' });
    for (const url of ['connection', 'incidents', 'handoffs', 'local-receipts']) {
      expect((await app.inject({ url: '/memory/' + url, headers })).statusCode).toBe(200);
    }
    expect((await app.inject({ method: 'POST', url: '/memory/drafts', headers, payload: {} })).statusCode).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  } finally { await app.close(); }
});

it('exposes distinct provider contracts without contacting the remote adapter', async () => {
  const { memory } = session();
  const providers: ProjectMemory[] = [memory, projectMemory('offline-test', { projectId: 'alpha', space: 'one' })];
  expect(providers[0].capabilities).toMatchObject({ credentials: false, export: true });
  expect(providers[1].capabilities).toMatchObject({ credentials: true, briefing: true });
  expect(providers[1].exportRecords).toBeUndefined();
  expect(providers[0].briefing).toBeUndefined();
  expect(await providers[0].connect()).toMatchObject({ connectivity: 'verified' });
});

it('checks revisions inside local correction and deletion transactions', async () => {
  const { service, memory } = session();
  const sample = syntheticIncident();
  const id = sample.provenance.recordId;
  const record = { ...sample, provenance: { ...sample.provenance, projectId: 'alpha' } };
  const create = service.draft({ action: 'create', record });
  await service.approve(create.draftId, create.digest);
  const { revision } = await memory.get(id);
  const correct = service.draft({ action: 'correct', revision, record: { ...record, description: 'Uniquechanged' } });
  await service.approve(correct.draftId, correct.digest);
  await expect(memory.remove(id, revision)).rejects.toThrow('STALE_REVISION');
  expect(await memory.search('uniquechanged')).toHaveLength(1);
  const deletion = service.draft({ action: 'delete', revision: (await memory.get(id)).revision, recordId: id });
  await service.approve(deletion.draftId, deletion.digest);
  expect(await memory.find(id)).toBeNull();
  expect(await memory.search('uniquechanged')).toEqual([]);
});

it('requires explicit changes and never transfers records or falls back on a credential error', async () => {
  const { project, memory, home } = session();
  await memory.saveApproved(incident());
  const cloud = { kind: 'geniffy', space: 'one' } as const;
  expect(() => initialize('alpha', cloud, a, home)).toThrow();
  initialize('alpha', cloud, a, home, true);
  expect(isCurrent(project, home)).toBe(false);
  expect(runtime({}, a, home).service.provider).toBeUndefined();
  expect(() => runtime({ GENIFFY_SPACE: 'wrong' }, a, home)).toThrow('CREDENTIAL_SCOPE_MISMATCH');
  initialize('alpha', { kind: 'none' }, a, home, true);
  expect(() => runtime({}, a, home)).toThrow('PROVIDER_DISABLED');
  expect(await session(home).memory.get('incident-001')).toMatchObject({ recordId: 'incident-001' });
  expect(isCurrent(project, home)).toBe(false);
}, 15000);

it('keeps identical repo names and record IDs independent and checks the database owner', async () => {
  const left = session(), right = session(left.home, b, 'beta');
  await left.memory.saveApproved(incident());
  expect(await right.memory.find('incident-001')).toBeNull();
  expect(await right.memory.search(problem)).toEqual([]);
  await expect(right.memory.saveApproved(incident())).rejects.toThrow('INVALID_RECORD');
  await right.memory.saveApproved({ ...incident('incident-001', 'beta'), description: 'Independent issue' });
  expect((await left.memory.get('incident-001')).record.description).toBe(problem);
  expect(() => localMemory({ ...left.project, root: b }, left.home)).toThrow('PROJECT_MISMATCH');
});

it('requires preview approval, rejects fabricated evidence and never attests a manual observation', async () => {
  const { memory, service } = session();
  const record = { ...incident(), approval: 'pending' as const };
  const draft = service.draft({ action: 'create', record });
  await expect(memory.saveApproved(record)).rejects.toThrow();
  expect(() => service.draft({ action: 'create', record: { ...record, verification: {} } })).toThrow();
  await expect(service.approve(draft.draftId, 'bad')).rejects.toThrow('PREVIEW_MISMATCH');
  expect(await memory.find(record.provenance.recordId)).toBeNull();
  await service.approve(draft.draftId, draft.digest);
  await expect(service.approve(draft.draftId, draft.digest)).rejects.toThrow('DRAFT_UNAVAILABLE');
  expect(await advise(service, request)).toMatchObject({ outcome: 'WARN', incomplete: false });
  expect(memory.receipts.matches(incident())).toBe(false);
});

it('keeps a real attested failure and handoff through reopen and withholds stale recommendations', async () => {
  const first = session();
  const record = await controlled(first.service);
  const draft = await createHandoff(first.service, { projectId: 'alpha', incidentId: record.provenance.recordId,
    objective: 'Review', nextAction: 'Compare', constraints: [], risks: [], agent: { client: 'test', sessionId: 'test' },
    completed: ['Tested'], remaining: [], blockers: [] });
  const result = await first.service.approve(draft.draftId, draft.digest);
  first.close();
  const { service, memory } = session(first.home);
  expect((await memory.listHandoffs(record.provenance.recordId)).items[0].recordId).toBe(result.recordId);
  expect((await resumeHandoff(service, result.recordId, request.context)).actionable).toBe(true);
  expect(await advise(service, request)).toMatchObject({ outcome: 'BLOCK', fixes: [{ recommended: true }] });
  for (const delta of [{ dependencies: { node: 'changed' } }, { environment: 'changed' }]) {
    expect(await advise(service, { ...request, context: { ...request.context, ...delta } }))
      .toMatchObject({ outcome: 'WARN', fixes: [{ recommended: false, status: 'stale' }] });
  }
  await memory.saveApproved({ ...incident(), successfulFix: 'Another approach' });
  const conflict = await advise(service, request);
  expect(conflict).toMatchObject({ outcome: 'WARN', conflict: true });
  expect(conflict.fixes.every(f => !f.recommended)).toBe(true);
  expect('conflictSources' in conflict && conflict.conflictSources?.length).toBe(2);
}, 20000);

it('bounds results precisely and fails closed on truncated evidence', async () => {
  const { service, memory } = session();
  await controlled(service);
  let coverage: SearchCoverage | undefined;
  for (let i=0; i<20; i++) {
    await memory.saveApproved({ ...incident('other-' + i), provenance: {
      ...incident('other-' + i).provenance, recordedAt: '2020-01-01T00:00:00.000Z',
    } });
    if (i===18) {
      expect(await memory.search(problem, c=>{coverage=c;})).toHaveLength(20);
      expect(coverage).toMatchObject({ truncated: false });
    }
  }
  expect(await advise(service, request)).toMatchObject({ outcome: 'WARN', truncated: true, incomplete: true,
    search: { truncated: true }, fixes: [{ recommended: false }] });
  expect((await memory.recentIncidents()).truncated).toBe(true);
}, 20000);

it('binds SQL, treats malformed FTS expressions as data and indexes context', async () => {
  const { memory } = session();
  await memory.saveApproved(incident());
  // "OR" occurs literally in the recorded approach. It must not act as an operator.
  expect(await memory.search('" OR * ( NEAR(')).toEqual(await memory.search('or'));
  for (const text of [ "'; DROP TABLE records;--", '***', 'NOT : )', '""']) {
    expect(await memory.search(text)).toEqual([]);
  }
  for (const text of ['incident-001', 'DELAY.mts', fixtureContext().environment, 'ＺＥＲＯ']) {
    expect((await memory.search(text))[0].recordId).toBe('incident-001');
  }
  expect(await memory.search('absentterm')).toEqual([]);
  await expect(memory.search('password=example')).rejects.toThrow('UNSAFE_CONTENT');
  await expect(memory.get("' OR 1=1")).rejects.toThrow();
});

it('exports canonical project data only and imports execution evidence without receipt trust', async () => {
  const first = session();
  const proof = await controlled(first.service);
  const text = first.memory.exportRecords();
  expect(text).not.toContain(first.project.capability);
  const { memory, service } = session();
  const { digest } = memory.importRecords(text);
  expect(await memory.search(problem)).toEqual([]);
  expect(() => memory.importRecords(text, 'wrong')).toThrow('PREVIEW_MISMATCH');
  expect(memory.importRecords(text, digest)).toMatchObject({ imported: 1 });
  expect(memory.exportRecords()).toEqual(text);
  memory.receipts.attest(proof); // Even a pre-existing marker must not upgrade an imported claim.
  expect(await advise(service, request)).toMatchObject({ outcome: 'WARN', fixes: [{ status: 'reported', recommended: false }] });
  expect(() => memory.importRecords(text, digest)).toThrow('DUPLICATE_RECORD');
}, 20000);

it('rejects oversized, malformed, wrong-project, duplicate and sensitive archives', async () => {
  const { memory } = session();
  const archive = { version: 1, projectId: 'alpha', records: [incident()] };
  for (const text of ['{', 'x'.repeat(archiveLimit+1), JSON.stringify({ ...archive, version: 2 }),
    JSON.stringify({ ...archive, projectId: 'beta' }), JSON.stringify({ ...archive, credentials: 'bad' }),
    JSON.stringify({ ...archive, records: [archive.records[0], archive.records[0]] }),
    JSON.stringify({ ...archive, records: [{ ...incident(), description: 'password=example' }] })]) {
    expect(() => memory.importRecords(text)).toThrow();
  }
  expect((await memory.recentIncidents()).items).toEqual([]);
});

it('rolls back both record and FTS inserts on a duplicate halfway through an archive', async () => {
  const { memory } = session();
  await memory.saveApproved(incident('duplicate'));
  const text = JSON.stringify({ version: 1, projectId: 'alpha', records: [incident('first'), incident('duplicate')] });
  const { digest } = memory.importRecords(text);
  expect(() => memory.importRecords(text, digest)).toThrow('DUPLICATE_RECORD');
  expect(await memory.find('first')).toBeNull();
  expect(await memory.search(problem)).toHaveLength(1);
});

it('permits concurrent readers, classifies a blocked writer and recovers after process interruption', async () => {
  const { memory, home } = session();
  const reader = session(home);
  await memory.saveApproved(incident());
  const worker = spawn(process.execPath, [...process.execArgv.filter(x=>x==='--experimental-sqlite'), '-e', `
    const db = new (require('node:sqlite').DatabaseSync)(process.argv[1]);
    db.exec('BEGIN IMMEDIATE; DELETE FROM records');
    process.send('locked');
    setInterval(()=>{},1000);
  `, path(home)], { cwd: scratch, windowsHide: true, stdio: ['ignore','ignore','ignore','ipc'],
    env: { SystemRoot: process.env.SystemRoot, NODE_OPTIONS: process.env.NODE_OPTIONS } });
  try {
    await once(worker, 'message', { signal: AbortSignal.timeout(5000) });
    expect((await reader.memory.get('incident-001')).recordId).toBe('incident-001');
    await expect(memory.saveApproved(incident('second'))).rejects.toThrow('LOCAL_BUSY');
  } finally {
    if (worker.exitCode === null) {
      const exited = once(worker, 'exit');
      worker.kill();
      await exited;
    }
  }
  await memory.saveApproved(incident('second'));
  expect(await reader.memory.search(problem)).toHaveLength(2);
}, 15000);

it('rejects corrupt storage without reinitialization and degrades invalid row guidance', async () => {
  const first = session();
  await first.memory.saveApproved(incident());
  const raw = new DatabaseSync(path(first.home));
  raw.exec("UPDATE records SET payload='{}'");
  raw.close();
  expect(await advise(first.service, request)).toMatchObject({ outcome: 'UNKNOWN', incomplete: true, reason: 'LOCAL_CORRUPT' });
  first.close();
  writeFileSync(path(first.home), 'invalid database');
  expect(() => localMemory(first.project, first.home)).toThrow('LOCAL_CORRUPT');
  expect(readFileSync(path(first.home), 'utf8')).toBe('invalid database');
});

it('migrates version one conservatively and rejects newer schemas', async () => {
  const first = session();
  await first.memory.saveApproved(incident());
  first.close();
  const raw = new DatabaseSync(path(first.home));
  raw.exec('ALTER TABLE records DROP COLUMN imported; PRAGMA user_version=1');
  raw.close();
  const migrated = session(first.home);
  expect((await migrated.memory.get('incident-001')).imported).toBe(true);
  migrated.close();
  const newer = new DatabaseSync(path(first.home));
  newer.exec('PRAGMA user_version=99');
  newer.close();
  expect(() => localMemory(first.project, first.home)).toThrow('LOCAL_SCHEMA_UNSUPPORTED');
});
