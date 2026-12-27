import { Geniffy, GeniffyError, DEFAULT_BASE_URL } from 'geniffy';
import { z } from 'zod';
import { PROJECT } from '../contracts/memory.js';

import { MemoryError } from '../memory/provider.js';
export { MemoryError };

export function clientFor(key: string) {
  if (!key.trim()) throw new MemoryError(503, 'MEMORY_DISABLED');
  return new Geniffy({
    apiKey: key, baseURL: DEFAULT_BASE_URL, maxRetries: 0, timeout: 8000,
    fetch: async (url, init) => {
      const response = await fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(8000) });
      // SDK 0.8.0 follows text continuations automatically. Its first page (100k)
      // fits every permitted record (32k). Refuse partial or looping responses.
      if (response.ok && new URL(String(url)).pathname.endsWith('/text')) {
        const page = await response.clone().json();
        if (typeof page?.text !== 'string' || page.next != null) throw new MemoryError(502, 'INVALID_SOURCE');
      }
      return response;
    },
  });
}

// SDK 0.8.0 forwards /v1/me verbatim but omits the documented limited flag in its type.
export async function checkScope(bound: Geniffy, space: string) {
  const restricted = z.object({ limited: z.literal(true), space: z.literal(space) });
  if (!restricted.safeParse(await bound.me()).success) {
    throw new MemoryError(403, 'RESTRICTED_PROJECT_KEY_REQUIRED');
  }
}

export async function checkIsolation(client: Geniffy, space: string = PROJECT,
  control = 'devrecall_isolation_control') {
  // The default identity must itself resolve to the project. Never read unscoped content.
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(control) || control.toLowerCase() === space.toLowerCase()) {
    throw new MemoryError(400, 'INVALID_CONTROL_SPACE');
  }
  await checkScope(client, space);
  await checkScope(client.space(space), space);
  try {
    await client.space(control).me();
  } catch (error) {
    if (error instanceof GeniffyError && error.status === 403 && error.code === 'out_of_scope') return;
    throw error;
  }
  throw new MemoryError(403, 'ISOLATION_UNCONFIRMED');
}

export function safeError(error: unknown): MemoryError {
  if (error instanceof MemoryError) return error;
  if (error instanceof GeniffyError) {
    if (error.cause instanceof MemoryError) return error.cause;
    if (error.cause instanceof Error && ['AbortError', 'TimeoutError'].includes(error.cause.name)) {
      return new MemoryError(504, 'PROVIDER_TIMEOUT');
    }
    if (error.status === 429) return new MemoryError(429, 'PROVIDER_RATE_LIMIT');
    if (error.status === 401) return new MemoryError(503, 'PROVIDER_AUTHENTICATION_FAILED');
    if (error.status === 402) return new MemoryError(402,
      error.code === 'allowance_used' ? 'PROVIDER_ALLOWANCE_USED' : 'PROVIDER_BILLING_RESTRICTED');
    if (error.status === 403) return new MemoryError(503,
      error.code === 'out_of_scope' ? 'PROVIDER_OUT_OF_SCOPE' : 'PROVIDER_ACCESS_DENIED');
    if (error.status === 404) return new MemoryError(404, 'SOURCE_NOT_FOUND');
    if (!error.status) return new MemoryError(503, 'PROVIDER_UNREACHABLE');
  }
  if (error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name)) {
    return new MemoryError(504, 'PROVIDER_TIMEOUT');
  }
  return new MemoryError(502, 'PROVIDER_FAILURE');
}
