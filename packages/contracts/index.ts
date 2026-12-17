import { z } from 'zod';

const id = z.string().trim().min(1).max(160);
const note = z.string().trim().min(1).max(2000);
const gitSha = z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/);
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const count = z.number().int().nonnegative();

export const ApprovalStatus = z.enum(['pending', 'approved', 'rejected']);
export const AgentIdentity = z.object({ client: id, sessionId: id });
export const MemoryProvenance = z.object({
  recordId: id, projectId: id, taskId: id, symptomFingerprint: id,
  agent: AgentIdentity, recordedAt: z.iso.datetime(), baseRevision: gitSha,
  relatedRecordIds: z.array(id), providerRecordId: id.optional(),
});
export const FailedApproach = z.object({
  id, approach: note, expected: note, observed: note, testId: id,
  exitCode: count.positive(), diffDigest: digest,
});

const executedRun = z.object({
  runId: id, revision: gitSha, exitCode: count,
  target: z.enum(['passed', 'failed']), passed: count, failed: count,
});
export const ExecutionEvidence = z.object({
  kind: z.literal('execution'), testId: id, runnerVersion: id,
  harnessDigest: digest, evidenceDigest: digest, run: executedRun,
});
export const TestEvidence = z.discriminatedUnion('kind', [
  ExecutionEvidence,
  z.object({ kind: z.literal('synthetic'), testId: id, expectedOutcome: note }),
]);

export const VerifiedFix = z.object({
  rationale: note, relativeFile: note, failedApproachIds: z.array(id),
  commit: gitSha, tree: gitSha, red: ExecutionEvidence, green: ExecutionEvidence,
}).refine(({ red, green, commit }) =>
  red.testId === green.testId && red.harnessDigest === green.harnessDigest &&
  red.runnerVersion === green.runnerVersion &&
  red.run.revision !== commit && red.run.target === 'failed' &&
  red.run.exitCode > 0 && red.run.failed > 0 &&
  green.run.revision === commit && green.run.target === 'passed' &&
  green.run.exitCode === 0 && green.run.failed === 0 && green.run.passed > 0,
{ message: 'Expected matched red and green execution evidence for the fix' });

export const AgentHandoff = z.object({
  done: z.array(note), next: z.array(note), broken: z.array(note),
  activeRecordIds: z.array(id), targetRevision: gitSha,
});
export const EngineeringIncident = z.object({
  version: z.literal(1), description: note, provenance: MemoryProvenance,
  approval: ApprovalStatus, failedApproaches: z.array(FailedApproach),
  verifiedFix: VerifiedFix.optional(), evidence: z.array(TestEvidence),
  handoff: AgentHandoff.optional(),
});
export const BenchmarkResult = z.object({
  pairId: id, baseRevision: gitSha, model: id, memory: z.enum(['on', 'off']),
  attempts: count, elapsedMs: count,
  outcome: z.enum(['solved', 'failed', 'timeout', 'integration-error']),
});

export const Health = z.object({
  status: z.literal('ok'),
  geniffy: z.object({
    credentialsConfigured: z.boolean(),
    projectSpaceConfigured: z.boolean(),
    connectivity: z.enum(['unverified', 'verified', 'failed']),
  }),
});
