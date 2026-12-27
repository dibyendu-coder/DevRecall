// Run after the production build. Never opens the user's profile.
import assert from 'node:assert/strict';
import { cpus, totalmem, tmpdir, release } from 'node:os';
import { dirname, join } from 'node:path';
import { realpathSync, mkdtempSync, readdirSync, statSync, rmSync } from 'node:fs';
import { localMemory } from '../dist/packages/memory/local.js';

const temp = realpathSync.native(tmpdir());
const home = realpathSync.native(mkdtempSync(join(temp, 'dr-performance-')));
assert.equal(dirname(home), temp);
const projectId = 'bench';
const project = { projectId, provider: { kind: 'local' }, root: process.cwd(), worktree: '1:2:3' };
const record = i => ({
  version: 1, description: 'Parser regression unique' + i, provenance: {
    recordId: 'case-' + i, projectId, taskId: 'parser', symptomFingerprint: 'unique' + i,
    agent: { client: 'benchmark', sessionId: 'synthetic' },
    recordedAt: new Date(1700000000000 + i).toISOString(), baseRevision: '0'.repeat(40), relatedRecordIds: [],
  }, approval: 'approved', failedApproaches: [{
    id: 'bad', approach: 'Skip validation', expected: 'Valid parse', observed: 'Parser error',
    testId: 'parse', exitCode: 1, diffDigest: '0'.repeat(64),
  }], evidence: [], kind: 'engineering', decisions: [],
  context: { revision: '0'.repeat(40), files: ['parser.ts'], component: 'parser', environment: 'synthetic' },
});
const memory = localMemory(project, home);
function distribution(samples) {
  samples.sort((a,b)=>a-b);
  return [0.5,0.95,0.99,1].map(q=>Number(samples[Math.ceil(samples.length*q)-1].toFixed(3)));
}
console.log(process.platform, release(), process.arch, cpus()[0].model, cpus().length, totalmem(), process.version, memory.capabilities);
try {
  let start = 0;
  for (const n of [100, 1000, 10000]) {
    while (start < n) {
      const count = Math.min(n-start, 500);
      const text = JSON.stringify({version:1,projectId,records:Array.from({length:count},(_,i)=>record(start+i))});
      const { digest } = memory.importRecords(text);
      assert.equal(memory.importRecords(text,digest).imported, count);
      start += count;
    }
    const get = [], rare = [], broad = [];
    for (let i=0; i<110; i++) {
      const index = (i*97)%n;
      const id = 'case-'+index;
      const t = performance.now();
      const source = await memory.get(id);
      const u = performance.now();
      const hits = await memory.search('unique'+index);
      const v = performance.now();
      let coverage;
      const common = await memory.search('parser', value => coverage=value);
      const w = performance.now();
      assert.equal(source.record.description, record(index).description);
      assert.deepEqual(hits.map(x=>x.recordId), [id]);
      assert.equal(coverage.truncated,true);
      assert.deepEqual(common.map(x=>x.recordId),Array.from({length:20},(_,j)=>'case-'+(n-1-j)));
      if(i>=10){get.push(u-t);rare.push(v-u);broad.push(w-v);}
    }
    assert.deepEqual(await memory.search('absentmarker'),[]);
    const folder=join(home,'.devrecall','memory');
    const sizes=Object.fromEntries(readdirSync(folder).map(file=>[file,statSync(join(folder,file)).size]));
    console.log(JSON.stringify({n, sizes,get:distribution(get),rare:distribution(rare),broad:distribution(broad)}));
  }
} finally {
  memory.close();
  assert.equal(realpathSync.native(home),home);
  assert.equal(dirname(home),temp);
  rmSync(home,{recursive:true,force:true,maxRetries:3});
}
