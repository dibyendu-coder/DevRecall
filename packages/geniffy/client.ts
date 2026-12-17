import { Geniffy, GeniffyError, DEFAULT_BASE_URL } from 'geniffy';
import { z } from 'zod';
import { PROJECT } from '../contracts/memory.js';

export class MemoryError extends Error {
  constructor(readonly statusCode: number, readonly code: string) {
    super(code);
  }
}

export function clientFor(key: string) {
  if (!key.trim()) throw new MemoryError(503, 'MEMORY_DISABLED');
  return new Geniffy({
    apiKey: key, baseURL: DEFAULT_BASE_URL, maxRetries: 0, timeout: 8000,
    fetch: (url, init) => fetch(url, {
      ...init, redirect: 'error', signal: AbortSignal.timeout(8000),
    }),
  });
}

// SDK 0.8.0 forwards /v1/me verbatim but omits the documented limited flag in its type.
const restricted = z.object({ limited: z.literal(true), space: z.literal(PROJECT) });

export async function checkScope(bound: Geniffy) {
  if (!restricted.safeParse(await bound.me()).success) {
    throw new MemoryError(403, 'RESTRICTED_PROJECT_KEY_REQUIRED');
  }
}

export async function checkIsolation(client: Geniffy) {
  // The default identity must itself resolve to the project. Never read unscoped content.
  await checkScope(client);
  await checkScope(client.space(PROJECT));
  try {
    await client.space('devrecall_isolation_control').me();
  } catch (error) {
    if (error instanceof GeniffyError && error.status === 403 && error.code === 'out_of_scope') return;
    throw error;
  }
  throw new MemoryError(403, 'ISOLATION_UNCONFIRMED');
}

export function safeError(error: unknown): MemoryError {
  if (error instanceof MemoryError) return error;
  if (error instanceof GeniffyError) {
    if (error.cause instanceof Error && ['AbortError', 'TimeoutError'].includes(error.cause.name)) {
      return new MemoryError(504, 'PROVIDER_TIMEOUT');
    }
    if (error.status === 429) return new MemoryError(429, 'PROVIDER_RATE_LIMIT');
    if (error.status === 401 || error.status === 403) return new MemoryError(503, 'PROVIDER_ACCESS_DENIED');
    if (error.status === 404) return new MemoryError(404, 'SOURCE_NOT_FOUND');
    if (!error.status) return new MemoryError(503, 'PROVIDER_UNREACHABLE');
  }
  if (error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name)) {
    return new MemoryError(504, 'PROVIDER_TIMEOUT');
  }
  return new MemoryError(502, 'PROVIDER_FAILURE');
}
