import { z } from 'zod';
import { EngineeringContext } from './guidance.js';
import { AgentIdentity } from './index.js';
import { PROJECT, ProjectId } from './project.js';

const line = z.string().trim().min(1).max(400);
const lines = z.array(line).max(8);
export const HandoffId = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{2,99}$/);
const citation = z.strictObject({
  recordId: HandoffId, sourceId: HandoffId, revision: z.string().regex(/^[a-f0-9]{64}$/),
});
export const HandoffDetails = z.strictObject({
  objective: line, nextAction: line, risks: lines, constraints: lines,
  incident: citation, parent: citation.optional(),
});
export const handoffFor = (projectId: string) => HandoffDetails.omit({ incident: true, parent: true }).extend({
  projectId: z.literal(ProjectId.parse(projectId)), incidentId: HandoffId, parentId: HandoffId.optional(),
  agent: AgentIdentity.strict(),
  completed: lines, remaining: lines, blockers: lines,
}).strict();
export const HandoffDraft = handoffFor(PROJECT);
export const ResumeContext = z.strictObject({ context: EngineeringContext.default({}) });
