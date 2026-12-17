import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valid } from './subject.mjs';

for (const [page, expected] of [[0,false],[1,true],[1.5,false],[3,true],[4,false]]) {
  test('page ' + page, () => assert.equal(valid(page, 3), expected));
}
