import { randomUUID } from 'node:crypto';
import type { z } from 'zod';
import { ActiveIdentity, PROJECT } from '../contracts/project.js';
import { mutationFor, recordFor, type Mutation } from '../contracts/memory.js';
import { MemoryError } from '../memory/provider.js';
import type { ProjectMemory } from '../memory/provider.js';
import { checkFields, hash } from './safety.js';
import { verifyFixture } from '../verification/runner.js';
import { Receipts } from '../verification/receipts.js';

type Change = z.infer<typeof Mutation>;
type Draft = { change: Change; digest: string; expires: number };

export class MemoryService {
  private drafts = new Map<string, Draft>();
  private busy = new Set<string>();

  readonly identity: Readonly<ActiveIdentity>;
  readonly receipts: Receipts;
  private readonly mutation;

  constructor(input: ActiveIdentity, readonly provider?: ProjectMemory, readonly home?: string) {
    this.identity = Object.freeze(ActiveIdentity.parse(input));
    const { projectId, space } = this.identity;
    if (provider && (provider.identity.projectId !== projectId || provider.identity.space !== space)) {
      throw new MemoryError(403, 'PROJECT_MISMATCH');
    }
    this.receipts = provider?.receipts ?? new Receipts(projectId, home);
    this.mutation = mutationFor(recordFor(projectId));
  }

  assertProject(projectId: string) {
    if (projectId !== this.identity.projectId) throw new MemoryError(403, 'PROJECT_MISMATCH');
  }

  get memory() {
    if (!this.provider) throw new MemoryError(503, 'MEMORY_DISABLED');
    return this.provider;
  }

  draft(input: unknown) {
    const change = this.mutation.parse(input);
    const observation = !this.identity.space && change.action === 'create' && change.record.kind === 'engineering' &&
      !change.record.verification && !change.record.evidence.length && !change.record.handoff &&
      change.record.context?.revision === change.record.provenance.baseRevision;
    if (change.action !== 'delete' && change.record.kind !== 'synthetic' && !observation) {
      throw new MemoryError(400, 'TRUSTED_RUNNER_REQUIRED');
    }
    return this.stage(change);
  }

  async verify(approval: unknown) {
    if (this.identity.space) this.assertProject(PROJECT);
    const verified = await verifyFixture(approval);
    const record = recordFor(this.identity.projectId).parse({
      ...verified, provenance: { ...verified.provenance, projectId: this.identity.projectId },
    });
    return this.stage({ action: 'create', record });
  }

  stageHandoff(record: unknown) {
    const change = this.mutation.parse({ action: 'create', record });
    if (change.action !== 'create' || change.record.kind !== 'handoff') {
      throw new MemoryError(400, 'EXPECTED_HANDOFF');
    }
    return this.stage(change);
  }

  private stage(change: Change) {
    if (change.action !== 'delete') {
      if (change.record.approval !== 'pending') throw new MemoryError(400, 'EXPECTED_PENDING');
      // The public API cannot attest to test execution, even with plausible run fields.
      if (change.record.verifiedFix) throw new MemoryError(400, 'TRUSTED_RUNNER_REQUIRED');
      checkFields(change.record);
      change.record.approval = 'approved';
    }
    const preview = JSON.stringify(change);
    if (Buffer.byteLength(preview) > 30000) throw new MemoryError(413, 'RECORD_TOO_LARGE');
    const now = Date.now();
    for (const [id, draft] of this.drafts) {
      if (draft.expires <= now) this.drafts.delete(id);
    }
    if (this.drafts.size >= 100) throw new MemoryError(429, 'DRAFT_LIMIT');
    const draftId = randomUUID();
    const digest = hash(preview);
    this.drafts.set(draftId, { change, digest, expires: now + 600000 });
    return { draftId, digest, state: 'pending', preview: JSON.parse(preview) };
  }

  async approve(draftId: string, digest: string) {
    const draft = this.drafts.get(draftId);
    if (!draft || draft.expires <= Date.now()) throw new MemoryError(404, 'DRAFT_UNAVAILABLE');
    if (draft.digest !== digest) throw new MemoryError(409, 'PREVIEW_MISMATCH');
    const { change } = draft;
    const id = change.action === 'delete' ? change.recordId : change.record.provenance.recordId;
    if (this.busy.has(id)) throw new MemoryError(409, 'WRITE_IN_PROGRESS');
    const provider = this.memory;
    this.busy.add(id);
    this.drafts.delete(draftId);
    try {
      const current = await provider.find(id);
      if (change.action === 'create') {
        if (current) {
          if (current.revision === hash(JSON.stringify(change.record))) return current;
          throw new MemoryError(409, 'DUPLICATE_RECORD');
        }
      } else {
        if (!current || current.revision !== change.revision) throw new MemoryError(409, 'STALE_REVISION');
        if (current.record.kind !== 'synthetic') throw new MemoryError(403, 'SYNTHETIC_ONLY');
        if (change.action === 'delete') {
          if (!provider.remove) throw new MemoryError(405, 'UNSUPPORTED_OPERATION');
          return await provider.remove(id, change.revision);
        }
        if (current.record.kind !== change.record.kind) throw new MemoryError(409, 'KIND_MISMATCH');
      }
      if (change.record.kind === 'engineering' && change.record.verification && !this.receipts.matches(change.record)) {
        this.receipts.attest(change.record);
      }
      return change.action === 'correct' ? await provider.saveApproved(change.record, change.revision)
        : await provider.saveApproved(change.record);
    } finally {
      this.busy.delete(id);
    }
  }
}
