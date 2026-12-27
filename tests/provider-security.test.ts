import { afterEach, expect, it, vi } from 'vitest';
import { verifyAccess } from '../apps/cli/onboarding.js';
import { clientHeaders } from '../apps/cli/memory.js';
import { buildServer } from '../apps/api/server.js';
import { runtime } from '../apps/api/runtime.js';
import { advise } from '../packages/verification/guidance.js';
import { legacyProfile } from './binding.js';

const key = 'synthetic-p3-canary';
const space = 'example_space';
const failure = (status: number, code: string) =>
  Response.json({ error: { code, message: 'Sensitive upstream response ' + key } }, { status });

afterEach(() => vi.unstubAllGlobals());

it.each([
  [401, 'bad_key', 'PROVIDER_AUTHENTICATION_FAILED'],
  [401, 'expired', 'PROVIDER_AUTHENTICATION_FAILED'],
  [402, 'allowance_used', 'PROVIDER_ALLOWANCE_USED'],
  [402, 'unknown', 'PROVIDER_BILLING_RESTRICTED'],
  [403, 'out_of_scope', 'PROVIDER_OUT_OF_SCOPE'],
  [403, 'admins_only', 'PROVIDER_ACCESS_DENIED'],
  [429, 'busy', 'PROVIDER_RATE_LIMIT'],
  [503, 'unavailable', 'PROVIDER_FAILURE'],
] as const)('sanitizes %i %s and withholds firewall recommendations', async (status, code, expected) => {
  const session = legacyProfile();
  const transport = vi.fn(async () => failure(status, code));
  vi.stubGlobal('fetch', transport);
  const { config, service } = runtime({ GENIFFY_SPACE: session.profile.identity.space, GENIFFY_API_KEY: key },
    process.cwd(), session.env.HOME);
  const app = buildServer(config, false, service);
  try {
    const probe = await verifyAccess(key, space);
    expect(probe.ok).toBe(false);
    expect(probe.message).toContain(expected);
    const result = await advise(service, { projectId: service.identity.projectId, problem: 'failure', context: {} });
    expect(result).toMatchObject({ outcome: 'UNKNOWN', reason: expected, incomplete: true, fixes: [] });
    const response = await app.inject({ url: '/memory/connection', headers: session.headers });
    expect(response.json().error.code).toBe(expected);
    expect(JSON.stringify([probe, result, response.body, config])).not.toContain(key);
    expect(transport).toHaveBeenCalledTimes(3);
  } finally { await app.close(); session.close(); }
});

it('checks the default, bound and negative-control identity without a content call', async () => {
  const seen: (string | null)[] = [];
  const transport = vi.fn(async (url: string, options: RequestInit) => {
    expect(new URL(url).pathname).toEqual('/v1/me');
    expect(options.method).toBe('GET');
    const target = new Headers(options.headers).get('x-geniffy-space');
    seen.push(target);
    if (target === 'other_space') return failure(403, 'out_of_scope');
    return Response.json({ limited: true, space });
  });
  vi.stubGlobal('fetch', transport);
  expect((await verifyAccess(key, space, 'other_space')).ok).toBe(true);
  expect(seen).toEqual([null, space, 'other_space']);
  expect((await verifyAccess(key, space, 'unrestricted')).ok).toBe(false);
  expect((await verifyAccess(key, space, space)).ok).toBe(false);
});

it('blocks reflected credentials in API data returned to CLI and dashboard clients', async () => {
  const session = legacyProfile();
  const { config, service } = runtime({ GENIFFY_SPACE: session.profile.identity.space, GENIFFY_API_KEY: key },
    process.cwd(), session.env.HOME);
  const app = buildServer(config, false, service);
  const marker = 'sensitive-canary';
  const headers = clientHeaders(session.profile);
  const upstream = vi.spyOn(service.memory, 'recentIncidents').mockResolvedValue({
    items: [{ recordId: key, sourceId: marker, processing: 'learned', kind: 'engineering',
      provider: 'geniffy', providerReview: 'unavailable', timestamp: undefined }], truncated: false,
  });
  try {
    const { dashboardCapability } = await import('../packages/geniffy/bindings.js');
    for (const client of [headers, { ...headers, 'x-devrecall-client': 'dashboard',
      'sec-fetch-site': 'same-origin', 'x-devrecall-binding': dashboardCapability(session.profile) }]) {
      const result = await app.inject({ url: '/memory/incidents', headers: client });
      expect(result.statusCode).toBe(502);
      expect(result.body).not.toContain(key);
      expect(result.body).not.toContain(marker);
    }
    expect(upstream).toHaveBeenCalledTimes(2);
    const blocked = await app.inject({ method: 'POST', url: '/memory/search', headers, payload: { query: key } });
    expect(blocked.statusCode).toBe(400);
    expect(blocked.body).not.toContain(key);
  } finally { await app.close(); session.close(); }
});
