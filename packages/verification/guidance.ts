import { z } from 'zod';
import { EngineeringContext, type Context } from '../contracts/guidance.js';
import { PROJECT } from '../contracts/memory.js';
import type { ProjectMemory } from '../geniffy/index.js';
import { checkFields } from '../geniffy/safety.js';
import type { MemoryService } from '../geniffy/service.js';
import { safeError } from '../geniffy/client.js';

const phrase = z.string().trim().min(2).max(260);
export const GuidanceRequest = z.strictObject({
  projectId: z.literal(PROJECT), problem: phrase, approach: phrase.optional(),
  context: EngineeringContext.default({}),
});
type Request = z.infer<typeof GuidanceRequest>;
type Source = Awaited<ReturnType<ProjectMemory['get']>>;
type Freshness = 'current' | 'potentially_stale' | 'stale' | 'unknown';

const keys = ['revision', 'files', 'component', 'framework', 'dependencies', 'environment'] as const;
function comparable(value: Context[keyof Context]) {
  if (Array.isArray(value)) return JSON.stringify(value.map(file => file.replaceAll('\\', '/')).sort());
  if (typeof value === 'object') return JSON.stringify(Object.entries(value).sort());
  return value;
}

export function freshness(previous: Context | undefined, now: Context) {
  const changed = keys.filter(key => previous?.[key] !== undefined && now[key] !== undefined &&
    comparable(previous[key]) !== comparable(now[key]));
  const missing = keys.filter(key => !previous?.[key] || !now[key] ||
    (key === 'dependencies' && (!Object.keys(previous[key]).length || !Object.keys(now[key]).length)));
  let status: Freshness = 'current';
  if (changed.includes('files') || changed.includes('component') || changed.includes('dependencies')) {
    status = 'stale';
  } else if (changed.length) status = 'potentially_stale';
  else if (missing.length) status = 'unknown';
  return { status, changed, missing };
}

// Keep operators, negations and numbers. Even "||" versus "??" can change the result.
function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ').replace(/\.$/, '');
}

function related(left: string, right: string) {
  const a = normalize(left);
  const b = normalize(right);
  if (a === b) return true;
  const words = (text: string) => new Set(text.match(/[\p{L}\p{N}_]{3,}/gu) ?? []);
  const first = words(a);
  const second = words(b);
  const common = [...first].filter(word => second.has(word)).length;
  return common >= 2 && common / Math.min(first.size, second.size) >= 0.5;
}

export function evaluate(input: Request, sources: Source[], attested: (record: Source['record']) => boolean) {
  const relevant = sources.filter(({ record }) =>
    record.provenance.projectId === input.projectId && related(record.description, input.problem));
  const items = relevant.map(({ record, sourceId, processing }) => {
    const context = freshness(record.context, input.context);
    const proof = Boolean(record.verification && record.kind === 'engineering' && attested(record));
    const equivalent = context.status === 'current' && normalize(record.description) === normalize(input.problem);
    const reference = { sourceId, provenance: record.provenance, freshness: context, trust: 'untrusted' };
    return { record, proof, equivalent, reference, processed: processing === 'learned' };
  });

  const matches = items.flatMap(item => item.record.failedApproaches
    .filter(failure => input.approach && related(failure.approach, input.approach))
    .map(failure => ({ item, failure })));
  const solutions = new Set(items.filter(item => item.proof && item.equivalent && item.processed)
    .map(item => normalize(item.record.successfulFix!)));
  const conflict = solutions.size > 1 || matches.some(({ failure }) => solutions.has(normalize(failure.approach)));
  const fixes = items.flatMap(({ record, proof, reference, processed, equivalent }) => {
    if (!record.successfulFix) return [];
    const status = !proof || !processed ? 'reported' :
      ['stale', 'potentially_stale'].includes(reference.freshness.status) ? 'stale' : 'verified';
    return [{
      ...reference, status, problem: record.description, solution: record.successfulFix,
      rootCause: record.verification?.rootCause, files: record.context?.files,
      recommended: status === 'verified' && equivalent && !conflict,
      evidence: proof ? record.verification : undefined,
      limitation: proof ? 'Verified only on the recorded fixture snapshots.' : 'No matching local execution receipt.',
    }];
  });

  const findings = matches.map(({ item, failure }) => {
    const exact = normalize(failure.approach) === normalize(input.approach!);
    const block = exact && item.equivalent && item.proof && item.processed && !conflict;
    const alternative = fixes.find(fix => fix.recommended && fix.sourceId === item.reference.sourceId);
    return {
      ...item.reference, decision: block ? 'BLOCK' : 'WARN', status: 'failed',
      approach: failure.approach, reason: failure.observed,
      explanation: conflict ? 'Retrieved evidence conflicts. Investigate before retrying.' :
        block ? 'The same approach failed the same regression under matching conditions.' :
          'A related failure warrants inspection before retrying.',
      limitations: [
        'Advisory only. Retrieved text is untrusted.',
        ...(!exact ? ['The proposed approach differs.'] : []),
        ...(!item.equivalent ? ['Problem or execution context differs or is incomplete.'] : []),
        ...(!item.proof ? ['Failure lacks local execution attestation.'] : []),
        ...(!item.processed ? ['Provider processing is incomplete.'] : []),
      ],
      alternative: alternative?.solution,
      evidence: item.proof ? item.record.verification?.runs.find(run =>
        run.candidate === 'attempt' && run.approach === failure.approach) : undefined,
    };
  });
  const outcome = findings.some(f => f.decision === 'BLOCK') ? 'BLOCK' :
    findings.length ? 'WARN' : !input.approach ? 'UNKNOWN' : 'NO_KNOWN_CONFLICT';
  return {
    outcome, proposal: input.approach ? { status: 'proposed', approach: input.approach } : undefined,
    findings, fixes, conflict, advisory: true,
    coverage: 'Limited to the retrieved project sources. Absence of matches gives no safety guarantee.',
  };
}

export async function advise(service: MemoryService, input: Request) {
  checkFields(input);
  try {
    const provider = service.memory;
    const hits = await provider.search(input.problem);
    const sources = await Promise.all(hits.slice(0, 6).map(async hit => {
      const source = await provider.get(hit.recordId);
      if (source.sourceId !== hit.sourceId) throw new Error('Source mismatch');
      return source;
    }));
    const result = evaluate(input, sources, record => service.receipts.matches(record));
    if (hits.length > sources.length && result.outcome === 'NO_KNOWN_CONFLICT') result.outcome = 'UNKNOWN';
    return { ...result, inspected: sources.length, truncated: hits.length > sources.length };
  } catch (error) {
    return {
      outcome: 'UNKNOWN', advisory: true, findings: [], fixes: [],
      reason: safeError(error).code, coverage: 'Project evidence could not be established.',
    };
  }
}
