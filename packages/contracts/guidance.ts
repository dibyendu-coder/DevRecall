import { z } from 'zod';
import { ExecutionEvidence } from './index.js';

const name = z.string().trim().min(1).max(120);
export const EngineeringContext = z.strictObject({
  revision: z.string().regex(/^[0-9a-f]{7,64}$/).optional(),
  files: z.array(name).min(1).max(20).optional(),
  component: name.optional(),
  framework: name.optional(),
  dependencies: z.record(name, name).optional(),
  environment: name.optional(),
});
export type Context = z.infer<typeof EngineeringContext>;

export const FixtureRun = ExecutionEvidence.extend({
  command: name,
  timestamp: z.iso.datetime(),
  summary: name,
  candidate: z.enum(['base', 'attempt', 'solution']),
  approach: name,
  failedCases: z.array(z.int().positive()).max(20).optional(),
}).strict();

const LegacyVerification = z.strictObject({
  origin: z.literal('controlled-typescript-fixture'),
  rootCause: z.string().min(1).max(500),
  runs: z.tuple([FixtureRun, FixtureRun, FixtureRun]),
}).refine(({ runs: [base, attempt, solution] }) =>
  base.candidate === 'base' && attempt.candidate === 'attempt' && solution.candidate === 'solution' &&
  [base, attempt].every(({ run }) => run.exitCode === 1 && run.target === 'failed' && run.failed > 0) &&
  solution.run.exitCode === 0 && solution.run.target === 'passed' && solution.run.failed === 0 &&
  solution.run.passed > 0 &&
  [attempt, solution].every(item => item.testId === base.testId &&
    item.runnerVersion === base.runnerVersion && item.harnessDigest === base.harnessDigest &&
    item.command === base.command) &&
  new Set([base, attempt, solution].map(item => item.run.revision)).size === 3 &&
  new Set([base, attempt, solution].map(item => item.run.runId)).size === 3,
'Expected distinct base, failed attempt and passing solution on the same harness');

const SnapshotVerification = z.strictObject({
  origin: z.literal('controlled-node-snapshots'),
  rootCause: z.string().min(1).max(500),
  runs: z.array(FixtureRun).min(2).max(6),
}).refine(({runs}) => {
  const base = runs[0];
  const solution = runs[runs.length - 1];
  const total = solution.run.passed;
  return total > 0 && solution.candidate === 'solution' && solution.run.exitCode === 0 &&
    solution.run.target === 'passed' && solution.run.failed === 0 &&
    runs.slice(0, -1).every((item, index) => item.candidate === (index === 0 ? 'base' : 'attempt') &&
      item.run.exitCode === 1 && item.run.target === 'failed' && item.run.failed > 0) &&
    runs.every(item => item.testId === base.testId && item.runnerVersion === base.runnerVersion &&
      item.harnessDigest === base.harnessDigest && item.command === base.command &&
      item.run.passed + item.run.failed === total && item.failedCases?.length === item.run.failed &&
      new Set(item.failedCases).size === item.run.failed && item.failedCases.every(id => id <= total)) &&
    new Set(runs.map(item => item.run.revision)).size === runs.length &&
    new Set(runs.map(item => item.run.runId)).size === runs.length;
}, 'Expected distinct red and green snapshots on one harness with consistent case counts');

export const Verification = z.discriminatedUnion('origin', [LegacyVerification, SnapshotVerification]);
