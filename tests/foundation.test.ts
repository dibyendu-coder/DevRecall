import { describe, expect, it } from 'vitest';
import { buildServer } from '../apps/api/server.js';
import { readConfig } from '../apps/api/config.js';
import { TestEvidence, VerifiedFix } from '../packages/contracts/index.js';

describe('environment', () => {
  it('defaults to a loopback API without credentials', () => {
    expect(readConfig({})).toEqual({
      host: '127.0.0.1', port: 3001, credentialsConfigured: false, projectSpaceConfigured: false,
    });
  });

  it('rejects invalid configuration without echoing values', () => {
    expect(() => readConfig({ PORT: 'private-invalid-value' })).toThrow(/^Invalid environment fields: PORT$/);
  });
});

describe('API', () => {
  it('reports configuration without exposing secrets or claiming live Geniffy access', async () => {
    const app = buildServer(readConfig({ GENIFFY_API_KEY: 'example-private-value', GENIFFY_SPACE: 'test_space' }));
    try {
      const response = await app.inject('/health');
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        status: 'ok',
        geniffy: { credentialsConfigured: true, projectSpaceConfigured: true, connectivity: 'unverified' },
      });
      expect(response.body).not.toContain('example-private-value');
      expect(response.body).not.toContain('test_space');
    } finally {
      await app.close();
    }
  });

  it('rejects unexpected query fields and returns consistent errors for unknown paths', async () => {
    const app = buildServer(readConfig({}));
    try {
      for (const [path, status, code] of [
        ['/health?unexpected=private-value', 400, 'INVALID_REQUEST'],
        ['/missing', 404, 'NOT_FOUND'],
      ] as const) {
        const response = await app.inject(path);
        expect(response.statusCode).toBe(status);
        expect(response.json()).toEqual({ error: { code, requestId: expect.any(String) } });
        expect(response.body).not.toContain('private-value');
      }
    } finally {
      await app.close();
    }
  });
});

describe('test evidence', () => {
  const synthetic = { kind: 'synthetic', testId: 'zero', expectedOutcome: 'Preserves zero' };
  const fixRevision = 'a'.repeat(40);
  const red = {
    kind: 'execution', testId: 'zero', runnerVersion: '1.0.0',
    harnessDigest: 'b'.repeat(64), evidenceDigest: 'c'.repeat(64),
    run: { runId: 'red', revision: '0'.repeat(40), exitCode: 1, target: 'failed', passed: 0, failed: 1 },
  };
  const green = {
    ...red, run: { runId: 'green', revision: fixRevision, exitCode: 0, target: 'passed', passed: 1, failed: 0 },
  };
  const fix = {
    rationale: 'Preserve zero', relativeFile: 'src/parser.ts', failedApproachIds: [],
    commit: fixRevision, tree: 'd'.repeat(40), red, green,
  };

  it('accepts matching execution evidence for a verified fix', () => {
    expect(VerifiedFix.safeParse(fix).success).toBe(true);
  });

  it('accepts synthetic evidence only as illustrative evidence', () => {
    expect(TestEvidence.safeParse(synthetic).success).toBe(true);
    expect(VerifiedFix.safeParse({ ...fix, green: synthetic }).success).toBe(false);
  });

  it('rejects green evidence from a different harness', () => {
    expect(VerifiedFix.safeParse({
      ...fix, green: { ...green, harnessDigest: 'e'.repeat(64) },
    }).success).toBe(false);
  });
});
