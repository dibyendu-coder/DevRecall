import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { provisionKey } from '../apps/provision/provision.js';
import { PROJECT } from '../packages/contracts/memory.js';

afterEach(() => vi.unstubAllGlobals());

function fixture(deny: boolean) {
  const folder = mkdtempSync(join(tmpdir(), 'devrecall-provision-'));
  const calls: string[] = [];
  let marker = '';
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    const headers = new Headers(init.headers);
    const space = headers.get('x-geniffy-space');
    const owner = headers.get('authorization') === 'Bearer offline-owner';
    calls.push(init.method + ' ' + path);
    if (path === '/v1/me') {
      if (owner) return Response.json({ space: null });
      if (deny && space === 'devrecall_isolation_control') {
        return Response.json({ error: { code: 'out_of_scope', message: 'denied' } }, { status: 403 });
      }
      return Response.json({ limited: true, space: PROJECT });
    }
    if (space !== PROJECT) return new Response(null, { status: 403 });
    if (path === '/v1/sources') return Response.json({ sources: [] });
    if (path === '/v1/memories' && owner) {
      const body = JSON.parse(String(init.body));
      marker = body.text;
      return Response.json({ source: { id: 'marker', external_id: body.external_id, status: 'reading' } });
    }
    if (path === '/v1/sources/marker/text') return Response.json({ text: marker });
    if (path === '/v1/keys' && owner) {
      return Response.json(init.method === 'GET' ? { keys: [] } : { id: 42, space: PROJECT, key: 'offline-restricted' });
    }
    if (path === '/v1/keys/42' && owner) return new Response(null, { status: 204 });
    return new Response(null, { status: 500 });
  });
  return { folder, calls, file: join(folder, 'app.env') };
}

it('provisions once and saves only the restricted credential after scope checks', async () => {
  const { folder, calls, file } = fixture(true);
  try {
    expect(await provisionKey('offline-owner', 'app', folder)).toBe('reading');
    const saved = readFileSync(file, 'utf8');
    expect(saved.includes('offline-owner')).toBe(false);
    expect(saved.includes('offline-restricted')).toBe(true);
    await expect(provisionKey('offline-owner', 'app', folder)).rejects.toMatchObject({ code: 'EEXIST' });
    expect(calls.filter(call => call === 'POST /v1/memories')).toHaveLength(1);
    expect(calls.filter(call => call === 'POST /v1/keys')).toHaveLength(1);
  } finally {
    rmSync(folder, { recursive: true });
  }
});

it('revokes only the freshly issued key when the isolation probe unexpectedly succeeds', async () => {
  const { folder, calls, file } = fixture(false);
  try {
    await expect(provisionKey('offline-owner', 'app', folder)).rejects.toThrow('ISOLATION_UNCONFIRMED');
    expect(calls.at(-1)).toBe('DELETE /v1/keys/42');
    expect(existsSync(file)).toBe(false);
  } finally {
    rmSync(folder, { recursive: true });
  }
});
