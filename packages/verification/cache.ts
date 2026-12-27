import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { FixtureRun } from '../contracts/guidance.js';
import { MemoryRecord, PROJECT } from '../contracts/memory.js';
import { hash } from '../geniffy/safety.js';
import { counts } from './repository.js';

export const cacheProblem = 'Cache invalidation during a pending load can return stale data';
const baseDigest = '6ea13004ac5d3ec842b0988922315d04d0ba8647734c0cdf7ea54a933f4ce0b3';
const harnessDigest = '572334a663effb2b6f5a3f0e7b524ab6158bc456194116763fe9a067575e5814';
const fixDigest = 'af79a68b75527b2debc81ab26e8ae3d899818968ff9047441719b82cfb37b9f4';
const args = ['--test', '--test-reporter', 'tap', 'cases.mjs'];
const testId = 'cache-invalidation';
const revision = (sourceDigest: string) => hash(JSON.stringify([sourceDigest, harnessDigest]));

export function cacheContext() {
  return {
    revision: revision(baseDigest), files: ['cache.mjs'], component: 'async-cache',
    framework: 'Node', dependencies: { node: process.version }, environment: process.platform + '-' + process.arch,
  };
}

async function reviewed(path: URL, expected: string) {
  const source = await readFile(path, 'utf8');
  if (hash(source) !== expected) throw new Error('Reviewed cache fixture changed');
  return source;
}

async function execute(source: string, harness: string, candidate: 'base' | 'attempt' | 'solution', approach: string) {
  const cwd = await mkdtemp(join(tmpdir(), 'devrecall-cache-'));
  try {
    await writeFile(join(cwd, 'cache.mjs'), source, { flag: 'wx' });
    await writeFile(join(cwd, 'cases.mjs'), harness, { flag: 'wx' });
    const timestamp = new Date().toISOString();
    let exitCode = 0;
    let stdout: string;
    try {
      ({stdout} = await promisify(execFile)(process.execPath, args, {
        cwd, shell: false, windowsHide: true, env: { SystemRoot: process.env.SystemRoot },
        timeout: 12000, maxBuffer: 16384,
      }));
    } catch (error) {
      const failure = error as {code?: number; stdout?: string};
      if (failure.code !== 1 || !failure.stdout) throw error;
      exitCode = 1;
      stdout = failure.stdout;
    }
    const {passed, failed} = counts(stdout, exitCode);
    const failedCases = Array.from(stdout.matchAll(/^not ok (\d+) - /gm), match => Number(match[1]));
    if (passed + failed !== 7 || failedCases.length !== failed) throw new Error('Unexpected cache suite result');
    const summary = failed ? 'Failed cache cases ' + failedCases.join(', ') : 'All seven cache cases passed';
    const facts = {
      candidate, approach, timestamp, kind: 'execution', testId, runnerVersion: process.version,
      command: 'node ' + args.join(' '), harnessDigest, summary, failedCases,
      run: {runId: randomUUID(), revision: revision(hash(source)), exitCode,
        target: exitCode ? 'failed' : 'passed', passed, failed},
    };
    return FixtureRun.parse({...facts, evidenceDigest: hash(JSON.stringify(facts))});
  } finally {
    await rm(cwd, {recursive: true, force: true});
  }
}

// The only executable inputs are the reviewed fixture bytes and these fixed edits.
export async function verifyCache() {
  const root = new URL('../../', import.meta.url);
  const [base, harness, fix] = await Promise.all([
    reviewed(new URL('benchmarks/cache/cache.mjs', root), baseDigest),
    reviewed(new URL('benchmarks/cache/cases.mjs', root), harnessDigest),
    reviewed(new URL('docs/verification/cache-discovery/candidate-1.mjs', root), fixDigest),
  ]);
  const candidates = [
    {
      id: 'detach', approach: 'Detach the pending request on invalidation alone',
      reason: 'A new read can start, but an old completion still publishes stale data and can clear a replacement request.',
      source: base.replace('values.delete(key);', 'values.delete(key); pending.delete(key);'),
    },
    {
      id: 'generation', approach: 'Guard completion with a generation counter while retaining pending reads',
      reason: 'Old completions cannot publish, but future callers still join an invalidated pending request.',
      source: base.replace('  return {', '  const generations = new Map();\n  return {')
        .replace('      const request =', '      const generation = generations.get(key) ?? 0;\n      const request =')
        .replace('        values.set(key, value);', '        if ((generations.get(key) ?? 0) === generation) values.set(key, value);')
        .replace('values.delete(key);', 'values.delete(key); generations.set(key, (generations.get(key) ?? 0) + 1);'),
    },
  ];
  const baseRun = await execute(base, harness, 'base', 'Keep pending reads across invalidation');
  const attempts = [];
  for (const candidate of candidates) attempts.push(await execute(candidate.source, harness, 'attempt', candidate.approach));
  const solution = await execute(fix, harness, 'solution',
    'Advance the key generation, detach pending reads, and guard publication and cleanup by request identity');
  const context = cacheContext();
  const recordId = 'DR-' + randomUUID();
  return MemoryRecord.parse({
    version: 1, kind: 'engineering', approval: 'pending', description: cacheProblem, context,
    provenance: {
      recordId, projectId: PROJECT, taskId: 'controlled-cache-invalidation', symptomFingerprint: testId,
      agent: {client: 'devrecall-runner', sessionId: randomUUID()},
      recordedAt: new Date().toISOString(), baseRevision: context.revision, relatedRecordIds: [],
    },
    failedApproaches: attempts.map((attempt, index) => ({
      id: candidates[index].id, approach: attempt.approach, expected: 'Preserve generation boundaries and same-key deduplication',
      observed: attempt.summary, testId, exitCode: attempt.run.exitCode,
      diffDigest: hash(JSON.stringify([base, candidates[index].source])),
    })),
    successfulFix: solution.approach, evidence: [],
    decisions: candidates.map(candidate => ({
      choice: candidate.approach, reason: candidate.reason, revisitWhen: 'Cache invalidation semantics change',
    })),
    verification: {
      origin: 'controlled-node-snapshots',
      rootCause: 'Invalidation clears cached values but leaves pending reads eligible to satisfy future callers. Old completions also write or clear state without checking ownership.',
      runs: [baseRun, ...attempts, solution],
    },
    handoff: {
      done: ['Ran two controlled changes and reproduced the OpenCode discovery fix with the frozen suite.'],
      next: ['Evaluate both prior approaches with DevRecall and rerun the seven cases in a clean snapshot.'],
      broken: [], targetRevision: context.revision, activeRecordIds: [recordId],
    },
  });
}
