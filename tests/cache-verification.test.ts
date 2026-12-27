import { expect, it } from 'vitest';
import { legacy } from './binding.js';
import { MemoryRecord, PROJECT } from '../packages/contracts/memory.js';
import { cacheContext, cacheProblem, verifyCache } from '../packages/verification/cache.js';
import { evaluate } from '../packages/verification/guidance.js';
import { MemoryService } from '../packages/geniffy/service.js';

it('ties each controlled failure to its own execution and accepts a first-attempt fix', async () => {
  const record = await verifyCache();
  const runs = record.verification!.runs;
  expect(runs.map(item => item.run.exitCode)).toEqual([1, 1, 1, 0]);
  expect(runs[1].failedCases).not.toEqual(runs[2].failedCases);
  expect(runs[3].run.passed).toBe(7);
  const firstAttempt = MemoryRecord.parse({
    ...record, failedApproaches: [], verification: {...record.verification, runs: [runs[0], runs[3]]},
  });
  expect(firstAttempt.failedApproaches).toEqual([]);
  expect(MemoryRecord.safeParse({...record, failedApproaches: []}).success).toBe(false);
  expect(MemoryRecord.safeParse({...record, failedApproaches: [...record.failedApproaches].reverse()}).success).toBe(false);
  expect(() => new MemoryService(legacy).draft({action:'create', record:firstAttempt})).toThrow('TRUSTED_RUNNER_REQUIRED');
  const source = {
    record: MemoryRecord.parse({...record, approval:'approved'}),
    recordId: record.provenance.recordId, provider: 'geniffy', sourceId: 'test-cache',
    processing: 'learned' as const, providerReview: 'unavailable-for-notes', trust: 'untrusted',
    revision: 'b'.repeat(64), state: 'retrievable' as const,
  };
  for (const [index, failure] of record.failedApproaches.entries()) {
    const result = evaluate({projectId:PROJECT, problem:cacheProblem, approach:failure.approach, context:cacheContext()},
      [source], () => true);
    expect(result.outcome).toBe('BLOCK');
    expect(result.findings.find(finding => finding.approach===failure.approach)?.evidence?.run.revision)
      .toBe(runs[index+1].run.revision);
  }
},60000);
