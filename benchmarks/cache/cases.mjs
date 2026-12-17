import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCache } from './cache.mjs';
function setup() {
  const calls = [];
  const cache = createCache(key => {
    const request = Promise.withResolvers();
    calls.push({ key, ...request });
    return request.promise;
  });
  async function until(count) {
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(calls.length, count, 'loader call count');
  }
  return { ...cache, calls, until };
}
test('shares concurrent reads and caches undefined', async () => {
  const c = setup(), a = c.get('a'), b = c.get('a');
  await c.until(1); c.calls[0].resolve(undefined);
  assert.deepEqual(await Promise.all([a,b]), [undefined,undefined]);
  assert.equal(await c.get('a'), undefined); await c.until(1);
});
test('a rejected load can be retried', async () => {
  const c = setup(), first = c.get('a');
  await c.until(1); c.calls[0].reject(Error('offline'));
  await assert.rejects(first, /offline/);
  const retry = c.get('a'); await c.until(2); c.calls[1].resolve(4);
  assert.equal(await retry,4);
});
for (const stale of ['resolves','rejects']) {
  test('old request '+stale+' while replacement is pending', async () => {
    const c = setup(), old = c.get('a'); await c.until(1);
    c.invalidate('a'); const next = c.get('a'); await c.until(2);
    if (stale === 'resolves') {c.calls[0].resolve(1); assert.equal(await old,1);}
    else {c.calls[0].reject(Error('expired')); await assert.rejects(old,/expired/);}
    const follower = c.get('a'); await c.until(2);
    c.calls[1].resolve(2); assert.deepEqual(await Promise.all([next,follower]),[2,2]);
  });
}
test('old completion cannot overwrite a newer cached value', async () => {
  const c = setup(), first = c.get('a'); await c.until(1);
  c.invalidate('a'); const second = c.get('a'); await c.until(2);
  c.calls[1].resolve(2); assert.equal(await second,2);
  c.calls[0].resolve(1); assert.equal(await first,1);
  assert.equal(await c.get('a'),2);
});
test('invalidation leaves another key in flight', async () => {
  const c = setup(), first = c.get('b'); await c.until(1);
  c.invalidate('a'); const second = c.get('b'); await c.until(1);
  c.calls[0].resolve(3); assert.deepEqual(await Promise.all([first,second]),[3,3]);
});
test('a detached completion cannot populate an empty cache', async () => {
  const c = setup(), old = c.get('a'); await c.until(1); c.invalidate('a');
  c.calls[0].resolve(8); assert.equal(await old,8);
  const fresh = c.get('a'); await c.until(2); c.calls[1].resolve(10);
  assert.equal(await fresh,10);
});
