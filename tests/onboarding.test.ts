import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { PassThrough } from 'node:stream';
import { initialize, resolveProject, type Project } from '../packages/geniffy/bindings.js';
import { credentialFor, manageCredential, windowsProtection, type Protection } from '../packages/geniffy/credentials.js';
import { maskedKey } from '../apps/cli/onboarding.js';
import { runtime } from '../apps/api/runtime.js';
import { buildServer } from '../apps/api/server.js';

const temp = realpathSync.native(tmpdir());
const scratch = realpathSync.native(mkdtempSync(join(temp, 'dr-setup-')));
if (dirname(scratch) !== temp) throw Error('Unsafe test boundary');
const a = join(scratch, 'repo a'), b = join(scratch, 'repo b');
const cloud = { kind: 'geniffy' as const, space: 'space_a' };
const first = 'synthetic-key-alpha', next = 'synthetic-key-changed';
const registry = (home: string) => join(home, '.devrecall', 'projects.json');
const profile = () => mkdtempSync(join(scratch, 'private-'));

beforeAll(() => {
  for (const root of [a, b]) {
    mkdirSync(root);
    if (realpathSync.native(root) !== root) throw Error('Unsafe repo');
    execFileSync('git', ['init', '-q', root], { windowsHide: true });
  }
});
afterEach(() => vi.unstubAllGlobals());
afterAll(() => {
  if (realpathSync.native(scratch) === scratch && dirname(scratch) === temp) {
    rmSync(scratch, { recursive: true, force: true });
  }
});

// Opaque simulator for deterministic scope and failure tests. No cryptography.
function store(): Protection {
  const items = new Map<string, { value: string; scope: string }>();
  return {
    protect(value, scope) {
      const ref = randomBytes(16).toString('hex');
      items.set(ref, { value, scope });
      return ref;
    },
    unprotect(ref, scope) {
      const entry = items.get(ref);
      if (!entry || entry.scope !== scope) throw Error('SECURE_STORAGE_UNAVAILABLE');
      return entry.value;
    },
  };
}

it('supports disabled initialization, safe retries and explicit cloud selection', () => {
  const home = profile();
  const disabled = initialize('alpha', { kind: 'none' }, a, home);
  expect(credentialFor(disabled, { GENIFFY_API_KEY: first }, home)).toEqual({ source: 'disabled' });
  expect(initialize('alpha', { kind: 'none' }, a, home)).toEqual(disabled);
  const configured = initialize('alpha', cloud, a, home);
  expect(configured.capability === disabled.capability).toBe(true);
  expect(credentialFor(configured, {}, home)).toEqual({ source: 'missing' });
  expect(() => initialize('other', cloud, a, home)).toThrow('PROJECT_MISMATCH');
  expect(() => initialize('alpha', { ...cloud, space: 'other' }, a, home)).toThrow('PROJECT_MISMATCH');
  expect(() => initialize('alpha', { kind: 'none' }, a, home)).toThrow('PROJECT_MISMATCH');
});

it('loads a canonical v1 registry without rewriting it until a managed change', () => {
  const home = profile();
  const { projectId, provider, ...base } = initialize('alpha', cloud, a, home);
  const old = { root: base.root, worktree: base.worktree, identity: { projectId, space: cloud.space },
    capability: base.capability };
  const file = registry(home);
  writeFileSync(file, JSON.stringify({ version: 1, bindings: [old] }, null, 2) + '\n');
  const project = resolveProject(a, home)!;
  expect(project.provider).toEqual(provider);
  expect(JSON.parse(readFileSync(file, 'utf8')).version).toBe(1);
  manageCredential(project, 'set', first, a, home, store());
  expect(JSON.parse(readFileSync(file, 'utf8')).version).toBe(2);
});

it('isolates credentials, rejects reference swaps, replaces and removes only the selected entry', () => {
  const home = profile(), os = store();
  const left = manageCredential(initialize('alpha', cloud, a, home), 'set', first, a, home, os);
  const right = manageCredential(initialize('beta', { ...cloud, space: 'space_b' }, b, home), 'set', next, b, home, os);
  expect(initialize('alpha', cloud, a, home)).toEqual(left);
  expect(() => manageCredential(left, 'set', first, a, home, os)).toThrow('ALREADY_CONFIGURED');
  expect(credentialFor(left, {}, home, os).key).toBe(first);
  expect(credentialFor(right, {}, home, os).key).toBe(next);
  expect(() => credentialFor({ ...right, provider: left.provider }, {}, home, os)).toThrow('SECURE_STORAGE_UNAVAILABLE');
  expect(() => credentialFor({ ...left, projectId: 'changed' }, {}, home, os)).toThrow('SECURE_STORAGE_UNAVAILABLE');
  expect(readFileSync(registry(home), 'utf8')).not.toContain('synthetic-key');
  const replaced = manageCredential(left, 'replace', next, a, home, os);
  expect(credentialFor(replaced, {}, home, os).key).toBe(next);
  const removed = manageCredential(replaced, 'remove', undefined, a, home, os);
  expect(credentialFor(removed, {}, home, os).source).toBe('missing');
  expect(credentialFor(resolveProject(b, home)!, {}, home, os).key).toBe(next);
}, 15000);

it('ignores repository settings and requires a complete matching environment pair', () => {
  const home = profile(), os = store();
  const active = manageCredential(initialize('alpha', cloud, a, home), 'set', first, a, home, os);
  mkdirSync(join(a, '.devrecall'), { recursive: true });
  writeFileSync(join(a, '.devrecall', 'projects.json'), '{"keyFile":"foreign"}');
  writeFileSync(join(a, '.env'), 'GENIFFY_API_KEY=foreign');
  expect(credentialFor(resolveProject(a, home)!, {}, home, os).key).toBe(first);
  expect(credentialFor(active, { GENIFFY_API_KEY: next, GENIFFY_SPACE: cloud.space }, home, os).key).toBe(next);
  for (const env of [{ GENIFFY_API_KEY: next }, { GENIFFY_SPACE: cloud.space },
    { GENIFFY_API_KEY: next, GENIFFY_SPACE: 'space_b' }]) {
    expect(() => credentialFor(active, env, home, os)).toThrow('CREDENTIAL_SCOPE_MISMATCH');
  }
  const file = registry(home);
  const state = JSON.parse(readFileSync(file, 'utf8'));
  state.bindings[0].provider.keyFile = 'foreign';
  writeFileSync(file, JSON.stringify(state, null, 2) + '\n');
  expect(() => resolveProject(a, home)).toThrow();
});

it('preserves the previous credential after protection failure, lock contention and stale replacement', () => {
  const home = profile(), os = store();
  const original = manageCredential(initialize('alpha', cloud, a, home), 'set', first, a, home, os);
  const update = (snapshot: Project, value: string, protection = os) =>
    manageCredential(snapshot, 'replace', value, a, home, protection);
  const unavailable = { ...os, protect() { throw Error('SECURE_STORAGE_UNAVAILABLE'); } };
  expect(() => update(original, next, unavailable)).toThrow('SECURE_STORAGE_UNAVAILABLE');
  expect(() => update(original, next, { ...os, unprotect: () => 'wrong' })).toThrow();
  const changed = update(original, next);
  expect(() => update(original, 'concurrent')).toThrow('PROJECT_CHANGED');
  writeFileSync(registry(home) + '.lock', '', { flag: 'wx' });
  expect(() => update(changed, first)).toThrow();
  expect(credentialFor(resolveProject(a, home)!, {}, home, os).key).toBe(next);
});

it('hides typed and pasted keys, restores terminal mode and handles cancellation', async () => {
  for (const value of [first + 'x\b\r', first + '\x03', '\r', first + ' ']) {
    let echo = '';
    const input = Object.assign(new PassThrough(), { isTTY: true, isRaw: false,
      setRawMode(raw: boolean) { this.isRaw = raw; return this; } });
    const output = { isTTY: true, write(text: string) { echo += text; } };
    const promise = maskedKey(input as unknown as typeof process.stdin, output as unknown as typeof process.stderr);
    expect(input.isRaw).toBe(true);
    input.write(value);
    if (value.endsWith('\b\r')) expect(await promise).toBe(first);
    else await expect(promise).rejects.toThrow();
    expect(input.isRaw).toBe(false);
    expect(echo).not.toContain(first);
    expect(input.listenerCount('data')).toBe(0);
  }
});

it('invalidates a running API after settings change', async () => {
  const home = profile();
  const project = initialize('alpha', cloud, a, home);
  const { config, service } = runtime({}, a, home);
  const server = buildServer(config, false, service);
  try {
    expect((await server.inject('/health')).statusCode).toBe(200);
    manageCredential(project, 'set', first, a, home, store());
    expect((await server.inject('/health')).json().error.code).toBe('CONFIG_CHANGED_RESTART_API');
  } finally { await server.close(); }
});

it('preserves successful parallel registrations and tolerates a retry after lock contention', async () => {
  const home = profile();
  const ids = ['parallel_a', 'parallel_b'];
  const repos = [a, b];
  const runAt = (index: number) => promisify(execFile)(process.execPath,
    ['--import', import.meta.resolve('tsx'), join(process.cwd(), 'apps/cli/main.ts'),
      'init', '--id', ids[index], '--provider', 'none'],
    { cwd: repos[index], timeout: 15000, windowsHide: true, env: { USERPROFILE: home, HOME: home,
      PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, TEMP: scratch, TMP: scratch } });
  const results = await Promise.allSettled([runAt(0), runAt(1)]);
  expect(results.some(result => result.status === 'fulfilled')).toBe(true);
  for (const [index, result] of results.entries()) {
    if (result.status === 'rejected') await runAt(index);
    expect(resolveProject(repos[index], home)?.projectId).toBe(ids[index]);
  }
}, 35000);

it('uses actual Windows user protection or fails closed on unsupported platforms', () => {
  if (process.platform !== 'win32') {
    expect(() => windowsProtection.protect(first, 'a')).toThrow('SECURE_STORAGE_UNAVAILABLE');
    return;
  }
  const blob = windowsProtection.protect(first, 'project-a');
  expect(blob).not.toContain(first);
  expect(windowsProtection.unprotect(blob, 'project-a')).toBe(first);
  expect(() => windowsProtection.unprotect(blob, 'project-b')).toThrow('SECURE_STORAGE_UNAVAILABLE');
}, 40000);
