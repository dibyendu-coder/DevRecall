import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import { MemoryRecord, PROJECT } from '../contracts/memory.js';
import { FixtureRun } from '../contracts/guidance.js';
import { hash } from '../geniffy/safety.js';
import { MemoryError } from '../geniffy/client.js';
import { approaches, fingerprint, fixtureContext, harness, implementations, problem } from './fixture.js';

export const TestApproval = z.strictObject({
  fixture: z.enum(['delay', 'cache']),
  approveTests: z.literal(true),
});
const args = ['--no-warnings', '--experimental-strip-types', 'regression.mts'];
const report = z.strictObject({
  total: z.literal(4), failed: z.array(z.int().min(0).max(3)).max(4),
});

async function execute(candidate: keyof typeof implementations) {
  const cwd = await mkdtemp(join(tmpdir(), 'devrecall-delay-'));
  try {
    const source = implementations[candidate];
    await writeFile(join(cwd, 'delay.mts'), source, { flag: 'wx' });
    await writeFile(join(cwd, 'regression.mts'), harness, { flag: 'wx' });
    const timestamp = new Date().toISOString();
    let exitCode = 0;
    let output: string;
    try {
      const result = await promisify(execFile)(process.execPath, args, {
        cwd, shell: false, windowsHide: true, timeout: 5000, maxBuffer: 4096,
        env: { SystemRoot: process.env.SystemRoot }, encoding: 'utf8',
      });
      output = result.stdout;
    } catch (error) {
      const failure = error as { code?: number; killed?: boolean; stdout?: string };
      if (failure.killed || failure.code !== 1 || !failure.stdout) throw error;
      exitCode = failure.code;
      output = failure.stdout;
    }
    // Discard raw process output. Only the fixed case counts and zero assertion survive.
    const { total, failed } = report.parse(JSON.parse(output));
    if (exitCode !== Number(failed.length > 0) || (exitCode && !failed.includes(0))) {
      throw new Error('Unexpected assertion result');
    }
    const facts = {
      candidate, approach: approaches[candidate], timestamp,
      kind: 'execution', testId: 'delay-zero', runnerVersion: process.version,
      command: 'node ' + args.join(' '), harnessDigest: hash(harness),
      summary: failed.includes(0) ? 'Zero delay assertion failed' : 'All four assertions passed',
      run: {
        runId: randomUUID(), revision: fingerprint(source), exitCode,
        target: exitCode ? 'failed' : 'passed', passed: total - failed.length, failed: failed.length,
      },
    };
    return FixtureRun.parse({ ...facts, evidenceDigest: hash(JSON.stringify(facts)) });
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

export async function verifyFixture(approval: unknown) {
  const { fixture } = TestApproval.parse(approval);
  try {
    if (fixture === 'cache') return await (await import('./cache.js')).verifyCache();
    const base = await execute('base');
    const attempt = await execute('attempt');
    const solution = await execute('solution');
    const context = fixtureContext();
    return MemoryRecord.parse({
      version: 1, kind: 'engineering', approval: 'pending', description: problem, context,
      provenance: {
        recordId: 'DR-' + randomUUID(), projectId: PROJECT, taskId: 'controlled-delay',
        symptomFingerprint: 'delay-zero', agent: { client: 'devrecall-runner', sessionId: randomUUID() },
        recordedAt: new Date().toISOString(), baseRevision: context.revision, relatedRecordIds: [],
      },
      failedApproaches: [{
        id: 'clamp', approach: attempt.approach, expected: 'Zero delay stays zero',
        observed: attempt.summary, testId: attempt.testId, exitCode: attempt.run.exitCode,
        diffDigest: hash(JSON.stringify([implementations.base, implementations.attempt])),
      }],
      successfulFix: solution.approach, decisions: [], evidence: [],
      verification: {
        origin: 'controlled-typescript-fixture',
        rootCause: 'Logical OR treats a valid zero delay as missing and substitutes 250.',
        runs: [base, attempt, solution],
      },
    });
  } catch {
    throw new MemoryError(422, 'FIXTURE_VERIFICATION_FAILED');
  }
}
