import { homedir } from 'node:os';
import type { SQLOutputValue } from 'node:sqlite';
import { z } from 'zod';
import { Query, RecordId, recordFor, type RecordData } from '../contracts/memory.js';
import { LocalIdentity } from '../contracts/project.js';
import type { Project } from '../geniffy/bindings.js';
import { checkFields, checkText, hash } from '../geniffy/safety.js';
import { Receipts } from '../verification/receipts.js';
import { checked, openDatabase, transaction } from './database.js';
import { MemoryError, type ProjectMemory, type SearchCoverage, type Source } from './provider.js';

type Row = Record<string, SQLOutputValue>;
export const archiveLimit = 16 * 1024 * 1024;
const normalize = (value: string) => value.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ').replace(/\.$/, '');
const words = (value: string) => normalize(value).match(/[\p{L}\p{N}]+/gu) ?? [];

function terms(record: RecordData) {
  const context = record.context;
  return words([
    record.description, record.provenance.taskId, record.provenance.symptomFingerprint,
    ...record.failedApproaches.flatMap(f => [f.approach, f.observed]), record.successfulFix,
    ...record.decisions.map(d => d.choice), record.handoffDetails?.objective,
    context?.component, context?.environment, context?.framework, ...context?.files ?? [],
    ...Object.entries(context?.dependencies ?? {}).flat(),
  ].join(' ')).join(' ');
}

export function localMemory(project: Project, home = homedir()) {
  const identity = Object.freeze(LocalIdentity.parse({ projectId: project.projectId, provider: project.provider.kind }));
  const { projectId } = identity;
  const receipts = new Receipts(projectId, home, 'local');
  const schema = recordFor(projectId);
  const { db, fts } = openDatabase(project, home);
  const capabilities = { credentials: false, fullText: fts, export: true, import: true, deletion: 'synthetic' } as const;
  const metadata = (id: string, imported: boolean) => ({
    provider: 'local', recordId: id, sourceId: 'local-' + hash(projectId + '/' + id).slice(0, 24),
    processing: 'stored' as const, providerReview: 'not-applicable', imported,
  });

  function validate(value: unknown) {
    const result = schema.safeParse(value);
    if (!result.success || result.data.verifiedFix || result.data.approval !== 'approved' ||
        result.data.evidence.some(e => e.kind === 'execution') ||
        Buffer.byteLength(JSON.stringify(result.data)) > 30000) throw new MemoryError(400, 'INVALID_RECORD');
    checkFields(result.data);
    return result.data;
  }

  function decode(row: Row): Source {
    try {
      const text = String(row.payload);
      const record = validate(JSON.parse(text));
      const { recordId, recordedAt } = record.provenance;
      if (recordId !== row.id || row.project !== projectId || row.kind !== record.kind ||
          row.stamp !== recordedAt || row.incident !== (record.handoffDetails?.incident.recordId ?? null) ||
          JSON.stringify(record) !== text || row.revision !== hash(text) ||
          row.terms !== terms(record) || row.description !== normalize(record.description) ||
          (row.imported !== 0 && row.imported !== 1)) throw Error();
      return { ...metadata(recordId, Boolean(row.imported)), revision: row.revision, record,
        state: 'retrievable', trust: 'untrusted' };
    } catch { throw new MemoryError(503, 'LOCAL_CORRUPT'); }
  }

  function lookup(id: string) {
    checkText(RecordId.parse(id));
    const row = db.prepare('SELECT * FROM records WHERE project=? AND id=?').get(projectId, id);
    return row ? decode(row) : null;
  }
  function required(id: string) {
    const result = lookup(id);
    if (!result) throw new MemoryError(404, 'SOURCE_NOT_FOUND');
    return result;
  }

  function erase(id: string, revision: string) {
    const current = required(id);
    if (current.revision !== revision) throw new MemoryError(409, 'STALE_REVISION');
    if (current.record.kind !== 'synthetic') throw new MemoryError(403, 'SYNTHETIC_ONLY');
    if (fts) db.prepare('DELETE FROM terms_fts WHERE rowid=(SELECT seq FROM records WHERE project=? AND id=?)')
      .run(projectId, id);
    db.prepare('DELETE FROM records WHERE project=? AND id=? AND revision=?').run(projectId, id, revision);
  }

  function insert(record: RecordData, imported: boolean) {
    const { recordId, recordedAt } = record.provenance;
    if (lookup(recordId)) throw new MemoryError(409, 'DUPLICATE_RECORD');
    const text = JSON.stringify(record);
    const tokens = terms(record);
    const result = db.prepare(`INSERT INTO records(project,id,kind,incident,stamp,revision,payload,description,terms,imported)
      VALUES(?,?,?,?,?,?,?,?,?,?)`).run(projectId, recordId, record.kind, record.handoffDetails?.incident.recordId ?? null,
        recordedAt, hash(text), text, normalize(record.description), tokens, Number(imported));
    if (fts) db.prepare('INSERT INTO terms_fts(rowid,terms) VALUES(?,?)').run(result.lastInsertRowid, tokens);
  }

  function list(handoffs: boolean, incident?: string) {
    if (incident !== undefined) checkText(RecordId.parse(incident));
    const filter = handoffs ? "kind='handoff' AND (? IS NULL OR incident=?)" : "kind!='handoff'";
    return db.prepare(`SELECT * FROM records WHERE project=? AND ${filter}
      ORDER BY stamp DESC,id LIMIT 11`).all(projectId, ...handoffs ? [incident ?? null, incident ?? null] : []).map(decode);
  }

  function search(query: string, report?: (coverage: SearchCoverage) => void) {
    const q = Query.parse({ query }).query;
    checkText(q);
    // Build FTS syntax only from normalized letter/number runs. Never parse a caller's expression.
    const tokens = [...new Set(words(q))];
    const fullText = tokens.length && fts;
    const match = fullText ? 'seq IN (SELECT rowid FROM terms_fts WHERE terms_fts MATCH ?)' :
      tokens.map(() => "instr(' ' || terms || ' ', ?) > 0").join(' OR ') || '0';
    const parameters = fullText ? [tokens.map(t => '"' + t + '"').join(' OR ')] : tokens.map(t => ' ' + t + ' ');
    const phrase = normalize(q);
    // Rank ID, exact problem, then lexical hits. Each stream contributes at most
    // the lookahead window. Overlapping rows have equal or higher priority.
    const rows = db.prepare(`WITH exact_hits AS (
        SELECT seq FROM records INDEXED BY exact_recent WHERE project=? AND description=? ORDER BY stamp DESC,id LIMIT 21
      ), lexical AS (
        SELECT seq FROM records INDEXED BY recent WHERE project=? AND (${match}) ORDER BY stamp DESC,id LIMIT 21
      ), candidates AS (
        SELECT seq FROM records WHERE project=? AND id=?
        UNION SELECT seq FROM exact_hits UNION SELECT seq FROM lexical
      )
      SELECT * FROM records NOT INDEXED WHERE seq IN candidates AND project=?
      ORDER BY (id=?) DESC,(description=?) DESC,stamp DESC,id LIMIT 21`)
      .all(projectId, phrase, projectId, ...parameters, projectId, q, projectId, q, phrase);
    const hits = rows.slice(0, 20).map(row => {
      const { recordId, sourceId, trust } = decode(row);
      return { recordId, sourceId, trust };
    });
    report?.({ returned: hits.length, limitReached: rows.length > 20, truncated: rows.length > 20, invalid: 0, conflicts: [] });
    return hits;
  }

  const archive = z.strictObject({
    version: z.literal(1), projectId: z.literal(projectId), records: z.array(z.unknown()).max(10000),
  });
  function importRecords(text: string, digest?: string) {
    if (Buffer.byteLength(text) > archiveLimit) throw new MemoryError(413, 'ARCHIVE_TOO_LARGE');
    let data;
    try { data = archive.parse(JSON.parse(text)); }
    catch { throw new MemoryError(400, 'INVALID_ARCHIVE'); }
    const records = data.records.map(validate);
    const preview = { ...data, records };
    if (JSON.stringify(preview) !== text || new Set(records.map(r => r.provenance.recordId)).size !== records.length) {
      throw new MemoryError(400, 'INVALID_ARCHIVE');
    }
    const expected = hash(text);
    if (digest === undefined) return { digest: expected, preview };
    if (digest !== expected) throw new MemoryError(409, 'PREVIEW_MISMATCH');
    return transaction(db, () => {
      for (const record of records) insert(record, true);
      return { digest, imported: records.length };
    });
  }

  return {
    identity, receipts, capabilities,
    async connect() {
      return checked(() => {
        if (db.prepare('PRAGMA quick_check').get()?.quick_check !== 'ok') throw new MemoryError(503, 'LOCAL_CORRUPT');
        return { connectivity: 'verified', provider: 'local', capabilities };
      });
    },
    async get(id: string) { return checked(() => required(id)); },
    async status(id: string) { return checked(() => metadata(id, Boolean(required(id).imported))); },
    async find(id: string) { return checked(() => lookup(id)); },
    async recentIncidents() {
      const rows = checked(() => list(false));
      return { truncated: rows.length > 10, items: rows.slice(0, 10).map(({ recordId, imported, record }) => ({
        ...metadata(recordId, Boolean(imported)), kind: record.kind, timestamp: record.provenance.recordedAt,
      })) };
    },
    async listHandoffs(incident?: string) {
      const rows = checked(() => list(true, incident));
      return { truncated: rows.length > 10, trust: 'untrusted', items: rows.slice(0, 10).map(({ recordId, imported, record }) => ({
        ...metadata(recordId, Boolean(imported)), timestamp: record.provenance.recordedAt,
        incidentId: record.handoffDetails!.incident.recordId, parent: record.handoffDetails!.parent?.recordId,
      })) };
    },
    async search(query: string, report?: (coverage: SearchCoverage) => void) {
      return checked(() => search(query, report));
    },
    async saveApproved(input: RecordData, revision?: string) {
      const record = validate(input);
      if (record.verification && !receipts.matches(record)) throw new MemoryError(403, 'TRUSTED_RUNNER_REQUIRED');
      const id = record.provenance.recordId;
      return transaction(db, () => {
        if (revision !== undefined) {
          if (record.kind !== 'synthetic') throw new MemoryError(409, 'KIND_MISMATCH');
          erase(id, revision);
        }
        insert(record, false);
        return { ...metadata(id, false), state: 'accepted' as const };
      });
    },
    async remove(id: string, revision: string) {
      return transaction(db, () => {
        erase(id, revision);
        return { recordId: id, state: 'deleted' as const };
      });
    },
    exportRecords() {
      return transaction(db, () => {
        const size = db.prepare('SELECT count(*) AS n, sum(length(CAST(payload AS BLOB))) AS bytes FROM records WHERE project=?').get(projectId)!;
        if (Number(size.n) > 10000 || Number(size.bytes) > archiveLimit) throw new MemoryError(413, 'ARCHIVE_TOO_LARGE');
        const records = db.prepare('SELECT * FROM records WHERE project=? ORDER BY id').all(projectId).map(row => decode(row).record);
        const text = JSON.stringify({ version: 1, projectId, records });
        if (Buffer.byteLength(text) > archiveLimit) throw new MemoryError(413, 'ARCHIVE_TOO_LARGE');
        return text;
      });
    },
    importRecords,
    close() { db.close(); },
  } satisfies ProjectMemory;
}
