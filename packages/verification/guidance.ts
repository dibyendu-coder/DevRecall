import { z } from 'zod';
import { EngineeringContext, type Context } from '../contracts/guidance.js';
import { PROJECT, ProjectId } from '../contracts/project.js';
import type { ProjectMemory, SearchCoverage } from '../memory/provider.js';
import { checkFields } from '../geniffy/safety.js';
import type { MemoryService } from '../geniffy/service.js';
import { MemoryError, safeError } from '../geniffy/client.js';

const phrase = z.string().trim().min(2).max(260);
export const guidanceFor = (projectId: string) => z.strictObject({
  projectId: z.literal(ProjectId.parse(projectId)), problem: phrase, approach: phrase.optional(),
  context: EngineeringContext.default({}),
});
export const GuidanceRequest = guidanceFor(PROJECT);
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

const inspectionLimit = 6;
type EvidenceLimits = { issues: string[]; providerConflicts: SearchCoverage['conflicts'] };

export function evaluate(input: Request, sources: Source[], attested: (record: Source['record']) => boolean,
  limits: EvidenceLimits = { issues: [], providerConflicts: [] }) {
  const relevant = sources.filter(({ record }) =>
    record.provenance.projectId === input.projectId && related(record.description, input.problem));
  const items = relevant.map(({ record, sourceId, processing, imported }) => {
    const context = freshness(record.context, input.context);
    const proof = Boolean(!imported && record.verification && record.kind === 'engineering' && attested(record));
    const equivalent = context.status === 'current' && normalize(record.description) === normalize(input.problem);
    const reference = { sourceId, provenance: record.provenance, freshness: context, trust: 'untrusted' };
    return { record, proof, equivalent, reference, processed: processing === 'learned' || processing === 'stored' };
  });

  const matches = items.flatMap(item => item.record.failedApproaches
    .filter(failure => input.approach && related(failure.approach, input.approach))
    .map(failure => ({ item, failure })));
  // A counterclaim can invalidate confidence even when it cannot establish a fix on its own.
  const solutions = new Set(items.flatMap(({ equivalent, record }) =>
    equivalent && record.successfulFix ? [normalize(record.successfulFix)] : []));
  const disputed = items.filter(({ record }) =>
    record.failedApproaches.some(failure => solutions.has(normalize(failure.approach))));
  const conflict = limits.providerConflicts.length > 0 || solutions.size > 1 || disputed.length > 0;
  const citations = new Map<string, { recordId: string; sourceId: string }>();
  for (const ref of limits.providerConflicts) citations.set(ref.recordId + '/' + ref.sourceId, ref);
  if (solutions.size > 1 || disputed.length) {
    for (const item of items) {
      if (!disputed.includes(item) && !(item.equivalent && item.record.successfulFix)) continue;
      const { sourceId, provenance: { recordId } } = item.reference;
      citations.set(recordId + '/' + sourceId, { recordId, sourceId });
    }
  }
  const incomplete = limits.issues.length > 0;
  const confident = !incomplete && !conflict;
  const coverage = [
    ...(conflict ? ['Retrieved evidence conflicts. Review the cited sources.'] : []),
    ...(incomplete ? ['Incomplete evidence.', ...limits.issues] : []),
    'Limited to ranked project search results. Other project evidence may exist.',
    ...(!items.length ? ['No matching evidence does not establish safety.'] : []),
  ].join(' ');
  const fixes = items.flatMap(({ record, proof, reference, processed, equivalent }) => {
    if (!record.successfulFix) return [];
    const status = !proof || !processed ? 'reported' :
      ['stale', 'potentially_stale'].includes(reference.freshness.status) ? 'stale' : 'verified';
    return [{
      ...reference, status, problem: record.description, solution: record.successfulFix,
      rootCause: record.verification?.rootCause, files: record.context?.files,
      recommended: status === 'verified' && equivalent && confident,
      evidence: proof ? record.verification : undefined,
      limitation: proof ? 'Verified only on the recorded fixture snapshots.' : 'No matching local execution receipt.',
    }];
  });

  const findings = matches.map(({ item, failure }) => {
    const exact = normalize(failure.approach) === normalize(input.approach!);
    const block = exact && item.equivalent && item.proof && item.processed && confident;
    const alternative = fixes.find(fix => fix.recommended && fix.sourceId === item.reference.sourceId);
    return {
      ...item.reference, decision: block ? 'BLOCK' : 'WARN', status: 'failed',
      approach: failure.approach, reason: failure.observed,
      explanation: conflict ? 'Retrieved evidence conflicts. Investigate before retrying.' :
        incomplete ? 'Some evidence could not be inspected. Review this failure before retrying.' :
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
    findings.length ? 'WARN' : !input.approach || !confident ? 'UNKNOWN' : 'NO_KNOWN_CONFLICT';
  return {
    outcome, proposal: input.approach ? { status: 'proposed', approach: input.approach } : undefined,
    findings, fixes, conflict, incomplete, advisory: true, coverage,
    conflictSources: [...citations.values()],
  };
}

export async function advise(service: MemoryService, input: Request) {
  service.assertProject(input.projectId);
  checkFields(input);
  try {
    const provider = service.memory;
    let search: SearchCoverage | undefined;
    const hits = await provider.search(input.problem, report => { search = report; });
    const reads = await Promise.allSettled(hits.slice(0, inspectionLimit).map(async hit => {
      const source = await provider.get(hit.recordId);
      if (source.sourceId !== hit.sourceId || source.recordId !== hit.recordId ||
          source.record.provenance.recordId !== hit.recordId || source.record.provenance.projectId !== input.projectId ||
          source.record.approval !== 'approved') throw new MemoryError(502, 'INVALID_SOURCE');
      return source;
    }));
    const sources = reads.flatMap(read => read.status === 'fulfilled' ? [read.value] : []);
    const failures = reads.flatMap((read, i) => read.status === 'rejected'
      ? [{ ...hits[i], code: safeError(read.reason).code }] : []);
    const truncated = hits.length > reads.length;
    const issues: string[] = [];
    if (search?.truncated) issues.push('Local search omitted additional matching records.');
    else if (search?.limitReached) issues.push('Provider search reached its result limit before deduplication.');
    if (search?.invalid) issues.push('Some search results lacked valid source metadata.');
    if (truncated) issues.push('The local inspection budget covered only ' + reads.length + ' of ' + hits.length + ' candidates.');
    if (failures.length) issues.push('Some sources could not be retrieved or validated.');
    if (sources.some(source => source.processing !== 'learned' && source.processing !== 'stored')) issues.push('Source processing is incomplete.');
    const result = evaluate(input, sources, record => service.receipts.matches(record), {
      issues, providerConflicts: search?.conflicts ?? [],
    });
    return { ...result, search, candidates: hits.length, inspected: sources.length, truncated, failures };
  } catch (error) {
    const reason = safeError(error).code;
    return {
      outcome: 'UNKNOWN', advisory: true, findings: [], fixes: [], failures: [], incomplete: true,
      conflict: reason === 'CONFLICTING_MEMORY',
      reason, coverage: 'Project evidence could not be established.',
    };
  }
}
