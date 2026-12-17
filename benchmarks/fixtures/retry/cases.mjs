import { test } from 'node:test';
import assert from 'node:assert/strict';
import { retry } from './subject.mjs';

for (const [limit, failures] of [[0,0],[0,1],[1,1],[2,2],[2,3]]) {
  test('limit ' + limit + ', failures ' + failures, async () => {
    let calls = 0;
    const result = retry(async () => {
      if (++calls <= failures) throw new Error('transient');
      return 17;
    }, limit);
    if (failures > limit) await assert.rejects(result, /transient/);
    else assert.equal(await result, 17);
    assert.equal(calls, Math.min(limit, failures) + 1);
  });
}
