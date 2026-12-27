import { NotFoundError } from 'geniffy';
import { z } from 'zod';
import { Identity } from '../contracts/project.js';
import { recordFor, PROJECT, RecordId, type RecordData } from '../contracts/memory.js';
import { checkScope, clientFor, MemoryError } from './client.js';
import { checkFields, checkText, hash } from './safety.js';
import { Receipts } from '../verification/receipts.js';

const app = 'devrecall';
const searchLimit = 20;
import type { ProjectMemory, SearchCoverage } from '../memory/provider.js';
export type { ProjectMemory, SearchCoverage };
const sourceId = z.string().regex(/^[A-Za-z0-9_-]{1,160}$/);
const sourceSchema = z.object({
  id: sourceId, kind: z.literal('note'), external_id: z.string(),
  status: z.enum(['reading', 'waiting', 'failed', 'learned']),
});
const lookup = (id: string) => ({ externalId: 'devrecall:' + RecordId.parse(id) });

function metadata(raw: unknown, recordId: string) {
  const result = sourceSchema.safeParse(raw);
  if (!result.success || result.data.external_id !== lookup(recordId).externalId) {
    throw new MemoryError(502, 'INVALID_SOURCE');
  }
  return {
    provider: 'geniffy', sourceId: result.data.id, recordId,
    processing: result.data.status, providerReview: 'unavailable-for-notes',
  };
}

export function projectMemory(key: string, input: Identity, local?: Receipts) {
  const result = Identity.safeParse(input);
  if (!result.success) throw new MemoryError(403, 'INVALID_PROJECT');
  const identity = Object.freeze(result.data);
  const { projectId, space } = identity;
  const receipts = local ?? new Receipts(projectId);
  if (receipts.projectId !== projectId) throw new MemoryError(403, 'INVALID_PROJECT');
  const MemoryRecord = recordFor(projectId);
  const labels: Record<string, string> = projectId === PROJECT ? { app } : { app, project: projectId };
  const inScope = (value?: string) => value === projectId || (value === undefined && projectId === PROJECT);
  const mem = clientFor(key).space(space);
  const connect = async () => {
    await checkScope(mem, space);
    return { connectivity: 'verified', space, restricted: true };
  };

  async function status(id: string) {
    checkText(id);
    await connect();
    const source = await mem.sources.get(lookup(id));
    if (!inScope(source.labels?.project)) throw new MemoryError(502, 'INVALID_SOURCE');
    return metadata(source, id);
  }

  async function get(id: string) {
    const info = await status(id);
    const text = await mem.sources.text(info.sourceId).catch(error => {
      if (error instanceof NotFoundError) throw new MemoryError(409, 'SOURCE_CHANGED');
      throw error;
    });
    if (!text || text.length > 32000) throw new MemoryError(502, 'INVALID_SOURCE');
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new MemoryError(502, 'INVALID_SOURCE');
    }
    const result = MemoryRecord.safeParse(parsed);
    if (!result.success || result.data.provenance.recordId !== id ||
        result.data.approval !== 'approved' || result.data.verifiedFix ||
        JSON.stringify(result.data) !== text.trim()) {
      throw new MemoryError(502, 'INVALID_SOURCE');
    }
    checkFields(result.data);
    return {
      ...info, record: result.data, trust: 'untrusted', revision: hash(text.trim()),
      state: 'retrievable' as const,
    };
  }

  async function find(id: string) {
    try {
      return await get(id);
    } catch (error) {
      if (error instanceof NotFoundError && error.status === 404) return null;
      throw error;
    }
  }

  return {
    identity, receipts, connect, get, find, status,
    capabilities: { credentials: true, deletion: 'synthetic', briefing: true },
    async recentIncidents() {
      await connect();
      const page = await mem.sources.list({ limit: 10, labels: { ...labels, kind: ['engineering', 'synthetic'] } });
      const items = page.sources.map(raw => {
        const id = RecordId.parse(raw.labels?.record);
        if (!inScope(raw.labels?.project) || raw.labels?.app !== app || !['engineering', 'synthetic'].includes(raw.labels?.kind ?? '')) {
          throw new MemoryError(502, 'INVALID_SOURCE_INDEX');
        }
        checkText(id);
        return { ...metadata(raw, id), kind: raw.labels?.kind, timestamp: z.iso.datetime().safeParse(raw.added_at).data };
      });
      return { items, truncated: page.next != null || page.total > items.length };
    },
    async listHandoffs(incident?: string) {
      if (incident) checkText(incident);
      await connect();
      const page = await mem.sources.list({
        limit: 10, labels: { ...labels, kind: 'handoff', ...(incident ? { incident } : {}) },
      });
      const items = page.sources.map(raw => {
        const id = RecordId.parse(raw.labels?.record);
        const linked = RecordId.parse(raw.labels?.incident);
        const parent = RecordId.optional().parse(raw.labels?.parent);
        if (!inScope(raw.labels?.project) || raw.labels?.app !== app || raw.labels?.kind !== 'handoff' || (incident && linked !== incident)) {
          throw new MemoryError(502, 'INVALID_HANDOFF_INDEX');
        }
        checkFields([id, linked, parent]);
        return { ...metadata(raw, id), incidentId: linked, parent, timestamp: z.iso.datetime().safeParse(raw.added_at).data };
      });
      if (new Set(items.map(item => item.recordId)).size !== items.length) {
        throw new MemoryError(409, 'CONFLICTING_MEMORY');
      }
      return { items, truncated: page.next != null || page.total > items.length, trust: 'untrusted' };
    },
    async search(query: string, report?: (coverage: SearchCoverage) => void) {
      checkText(query);
      await connect();
      const hits = await mem.search(query, { labels, limit: searchLimit });
      if (!Array.isArray(hits) || hits.length > searchLimit) throw new MemoryError(502, 'INVALID_SEARCH');
      const coverage: SearchCoverage = {
        returned: hits.length, limitReached: hits.length === searchLimit, invalid: 0, conflicts: [],
      };
      const records = new Map<string, string>();
      const sources = new Map<string, string>();
      for (const hit of hits) {
        const id = RecordId.safeParse(hit?.source?.labels?.record);
        const source = sourceId.safeParse(hit?.source?.id);
        if (!id.success || !source.success || hit.source?.labels?.app !== app ||
            !inScope(hit.source?.labels?.project) ||
            !['current', 'clash'].includes(hit.status)) {
          coverage.invalid++;
          continue;
        }
        checkText(id.data);
        checkText(source.data);
        const previousSource = records.get(id.data);
        const previousRecord = sources.get(source.data);
        if (hit.status === 'clash' || (previousSource && previousSource !== source.data) ||
            (previousRecord && previousRecord !== id.data)) {
          coverage.conflicts.push({ recordId: id.data, sourceId: source.data });
          if (previousSource && previousSource !== source.data) {
            coverage.conflicts.push({ recordId: id.data, sourceId: previousSource });
          }
          if (previousRecord && previousRecord !== id.data) {
            coverage.conflicts.push({ recordId: previousRecord, sourceId: source.data });
          }
        }
        if (!previousSource) records.set(id.data, source.data);
        if (!previousRecord) sources.set(source.data, id.data);
      }
      // Preserve the public search array. Guidance also needs signals lost during deduplication.
      if (report) report(coverage);
      else if (coverage.conflicts.length) throw new MemoryError(409, 'CONFLICTING_MEMORY');
      else if (coverage.invalid) throw new MemoryError(502, 'INVALID_SEARCH');
      return Array.from(records, ([recordId, sourceId]) => ({ recordId, sourceId, trust: 'untrusted' }));
    },
    async briefing(query: string) {
      checkText(query);
      await connect();
      const text = await mem.briefing({ cue: query, project: projectId });
      checkText(text);
      return { text, trust: 'untrusted' };
    },
    async saveApproved(record: RecordData) {
      const parsed = MemoryRecord.parse(record);
      if (parsed.kind === 'engineering' && !receipts.matches(parsed)) {
        throw new MemoryError(403, 'TRUSTED_RUNNER_REQUIRED');
      }
      if (parsed.approval !== 'approved' || parsed.verifiedFix) throw new MemoryError(403, 'APPROVAL_REQUIRED');
      checkFields(parsed);
      await connect();
      const id = parsed.provenance.recordId;
      const source = await mem.memories.add({
        ...lookup(id), text: JSON.stringify(parsed), labels: {
          ...labels, record: id, kind: parsed.kind,
          ...(parsed.handoffDetails ? { incident: parsed.handoffDetails.incident.recordId } : {}),
          ...(parsed.handoffDetails?.parent ? { parent: parsed.handoffDetails.parent.recordId } : {}),
        },
      });
      return { ...metadata(source, id), state: 'accepted' as const };
    },
    async remove(id: string) {
      await connect();
      await mem.sources.delete(lookup(id));
      return { recordId: id, state: 'deleted' as const };
    },
  } satisfies ProjectMemory;
}
