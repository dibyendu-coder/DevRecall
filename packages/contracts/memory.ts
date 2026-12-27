import { z } from 'zod';
import { EngineeringIncident } from './index.js';
import { EngineeringContext, Verification } from './guidance.js';
import { HandoffDetails } from './handoff.js';

import { ProjectId, PROJECT } from './project.js';
export { PROJECT };
export const RecordId = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{2,99}$/);
export const Query = z.strictObject({ query: z.string().trim().min(1).max(300) });
const summary = z.string().trim().min(1).max(600);
export const EngineeringDecision = z.strictObject({
  choice: summary, reason: summary, revisitWhen: summary,
});

export const recordFor = (projectId: string) => EngineeringIncident.extend({
  kind: z.enum(['synthetic', 'engineering', 'handoff']),
  handoffDetails: HandoffDetails.optional(),
  decisions: z.array(EngineeringDecision).max(10),
  successfulFix: summary.optional(),
  context: EngineeringContext.optional(),
  verification: Verification.optional(),
  provenance: EngineeringIncident.shape.provenance.extend({
    projectId: z.literal(ProjectId.parse(projectId)), recordId: RecordId,
    providerRecordId: z.never().optional(),
  }).strict(),
}).strict().superRefine((record, ctx) => {
  const synthetic = record.kind === 'synthetic';
  if (record.kind === 'handoff' ? !record.handoffDetails || !record.handoff || !record.context?.revision ||
      Boolean(record.verification || record.verifiedFix || record.successfulFix ||
        record.failedApproaches.length || record.evidence.length) :
      Boolean(record.handoffDetails)) {
    ctx.addIssue({ code: 'custom', message: 'Invalid handoff or embedded evidence' });
  }
  if (record.evidence.some(item => (item.kind === 'synthetic') !== synthetic) ||
      (synthetic && (record.verifiedFix || record.verification))) {
    ctx.addIssue({ code: 'custom', message: 'Evidence kind mismatch' });
  }
  const failures = record.failedApproaches.map(f => f.id);
  if (record.verification) {
    const runs = record.verification.runs;
    const base = runs[0];
    const attempts = runs.slice(1, -1);
    const solution = runs[runs.length - 1];
    if (record.kind !== 'engineering' || record.evidence.length || record.verifiedFix ||
        failures.length !== attempts.length ||
        new Set(record.failedApproaches.map(failure => failure.approach)).size !== attempts.length ||
        record.failedApproaches.some((failure, index) => {
          const attempt = attempts[index];
          return !attempt || failure.approach !== attempt.approach || failure.exitCode !== attempt.run.exitCode ||
            failure.testId !== attempt.testId || failure.observed !== attempt.summary;
        }) ||
        record.successfulFix !== solution.approach || !record.context?.files ||
        record.context.revision !== base.run.revision || record.provenance.baseRevision !== base.run.revision) {
      ctx.addIssue({ code: 'custom', message: 'Inconsistent execution evidence' });
    }
  }
  if (new Set(failures).size !== failures.length ||
      record.verifiedFix?.failedApproachIds.some(id => !failures.includes(id))) {
    ctx.addIssue({ code: 'custom', message: 'Invalid failure references' });
  }
});
// Historical fixtures retain their original exact identity.
export const MemoryRecord = recordFor(PROJECT);
export type RecordData = z.infer<typeof MemoryRecord>;

export const Revision = z.string().regex(/^[a-f0-9]{64}$/);
export const mutationFor = (record: ReturnType<typeof recordFor>) => z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('create'), record }),
  z.strictObject({ action: z.literal('correct'), record, revision: Revision }),
  z.strictObject({ action: z.literal('delete'), recordId: RecordId, revision: Revision }),
]);
export const Mutation = mutationFor(MemoryRecord);
export const Approval = z.strictObject({
  confirmation: z.literal('approve'), digest: Revision,
});
