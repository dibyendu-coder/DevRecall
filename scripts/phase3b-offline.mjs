// Usage: node scripts/phase3b-offline.mjs <absolute installed package directory>
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { dirname, isAbsolute, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';

const pkg = process.argv[2];
assert.ok(isAbsolute(pkg));
const cli = join(pkg, JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).bin.devrecall);
assert.equal(realpathSync.native(cli),cli);
const temp = realpathSync.native(tmpdir());
const scratch = realpathSync.native(mkdtempSync(join(temp,'devrecall-offline-')));
assert.equal(dirname(scratch),temp);
const home = join(scratch,'profile');
const a = join(scratch,'one','same'), b = join(scratch,'two','same');
const guard = join(scratch,'guard.mjs');
const env = { USERPROFILE:home, HOME:home, PATH:process.env.PATH, SystemRoot:process.env.SystemRoot,
  TEMP:scratch, TMP:scratch, TMPDIR:scratch, GIT_CONFIG_NOSYSTEM:'1', GIT_CONFIG_GLOBAL:join(scratch,'empty') };
const args = ['--import',pathToFileURL(guard).href,cli];
let api;
function run(cwd,input,code=0,json=true) {
  const result = spawnSync(process.execPath,[...args,...input],{cwd,env,windowsHide:true,encoding:'utf8',timeout:30000});
  const output = (code===1 ? result.stderr : result.stdout).trim();
  assert.equal(result.status,code,input[0]+' '+(result.error?.code ?? result.signal ?? 'unexpected exit'));
  assert.doesNotMatch(output,/capability|GENIFFY_API_KEY/);
  const shown = input[0]==='approve' ? 1 : input[0]==='local' ? 2 : input.length;
  console.log(input.slice(0,shown).join(' '),'exit',code,json?'':output);
  return json ? JSON.parse(output) : output;
}
async function serve(cwd,writes) {
  const probe = createServer();
  probe.listen(0,'127.0.0.1');
  await once(probe,'listening');
  const port=String(probe.address().port);
  await new Promise(resolve=>probe.close(resolve));
  api=spawn(process.execPath,[...args,'serve'],{cwd,env:{...env,PORT:port,DEVRECALL_ALLOW_WRITES:String(writes)},windowsHide:true,stdio:'ignore'});
  env.DEVRECALL_API_URL='http://127.0.0.1:'+port;
  for(let i=0;i<150;i++){
    if(api.exitCode!==null)throw Error('API exited');
    if((await fetch(env.DEVRECALL_API_URL+'/health').catch(()=>null))?.ok)return;
    await delay(100);
  }
  throw Error('API timeout');
}
async function stop(){
  if(api && api.exitCode===null && api.signalCode===null) {
    const stopped=once(api,'exit');
    api.kill();
    await stopped;
  }
}
function approve(draft) {
  assert.equal(draft.state,'pending');
  const result=run(a,['approve',draft.draftId,draft.digest]);
  assert.equal(result.recordId,draft.preview.record.provenance.recordId);
  assert.equal(result.state,'accepted');
  console.log('approved',result.recordId,result.processing);
  return result.recordId;
}
try {
  mkdirSync(home);
  writeFileSync(guard,`import { Socket } from 'node:net';
    import { writeFileSync } from 'node:fs';
    const reject = () => { writeFileSync(new URL('./external-attempt',import.meta.url),''); throw Error('Offline'); };
    const connect=Socket.prototype.connect;
    Socket.prototype.connect=function(...args) {
      const opt=Array.isArray(args[0])?args[0][0]:args[0];
      if((opt?.host ?? args[1])!=='127.0.0.1') reject();
      return connect.apply(this,args);
    };
    const request=globalThis.fetch;
    globalThis.fetch=(url,options)=>new URL(url).origin.startsWith('http://127.0.0.1:')?request(url,options):reject();`);
  for (const dir of [a,b]) {
    mkdirSync(dir,{recursive:true});
    assert.equal(realpathSync.native(dir),dir);
    assert.equal(dirname(dirname(dir)),scratch);
    execFileSync('git',['init','-q',dir],{cwd:scratch,env,windowsHide:true});
  }
  run(a,['init','--provider','local'],0,false);
  const {projectId}=run(a,['project','status']);
  assert.match(run(a,['doctor','--check'],0,false),/SQLite integrity check passed/);
  await serve(a,true);
  const connection=run(a,['connection']);
  assert.equal(connection.capabilities.credentials,false);
  const revision='a'.repeat(40);
  const observation={version:1,kind:'engineering',approval:'pending',description:'Synthetic queue cursor skips first item',
    provenance:{projectId,recordId:'queue-001',taskId:'queue',symptomFingerprint:'cursor',
      agent:{client:'offline',sessionId:'example'},recordedAt:'2026-01-01T00:00:00.000Z',baseRevision:revision,relatedRecordIds:[]},
    context:{revision,files:['queue.ts'],component:'queue'},failedApproaches:[{id:'retry',approach:'Retry cursor',
      expected:'Read first item',observed:'Skipped item',testId:'queue',exitCode:1,diffDigest:'0'.repeat(64)}],decisions:[],evidence:[]};
  writeFileSync(join(a,'incident.json'),JSON.stringify(observation));
  const pending=run(a,['incident','incident.json']);
  assert.equal(run(a,['get','queue-001'],1).error,'SOURCE_NOT_FOUND');
  approve(pending);
  const proof=run(a,['verify','--fixture','delay','--approve-tests']);
  const runs=proof.preview.record.verification.runs.map(r=>[r.run.exitCode,r.run.passed,r.run.failed]);
  assert.deepEqual(runs,[[1,2,2],[1,3,1],[0,4,0]]);
  console.log('execution',JSON.stringify(runs));
  const id=approve(proof);
  await stop();
  await serve(a,true);
  assert.equal(run(a,['get','queue-001']).record.description,observation.description);
  const incident=run(a,['get',id]);
  assert.equal(incident.record.provenance.projectId,projectId);
  assert.equal(run(a,['search','zero delay'])[0].recordId,id);
  assert.equal(run(a,['search','zero delay','--coverage']).coverage.truncated,false);
  const check=run(a,['check','--fixture','delay','--approach',incident.record.failedApproaches[0].approach],2);
  const fix=run(a,['fixes','--fixture','delay']).fixes[0];
  assert.equal(check.outcome,'BLOCK');
  assert.equal(fix.recommended,true);
  assert.equal(fix.sourceId,incident.sourceId);
  console.log(check.outcome,fix.status,fix.solution,fix.sourceId);
  writeFileSync(join(a,'handoff.json'),JSON.stringify({projectId,incidentId:id,objective:'Review controlled timing',
    nextAction:'Compare context',constraints:[],risks:[],agent:{client:'offline',sessionId:'example'},
    completed:['Ran controlled comparison'],remaining:['Review evidence'],blockers:[]}));
  const handoff=approve(run(a,['handoff','create','handoff.json']));
  await stop();
  await serve(a,false);
  assert.equal(run(a,['handoff','show',handoff]).record.handoffDetails.incident.recordId,id);
  assert.equal(run(a,['resume',handoff,'--fixture','delay']).actionable,true);
  const output=run(a,['local','export'],0,false);
  const archive=join(home,'.devrecall','memory',output.split('/').at(-1));
  assert.equal(run(a,['local','import',archive]).preview.records.length,3);
  run(b,['init','--provider','local'],0,false);
  assert.notEqual(run(b,['project','status']).projectId,projectId);
  assert.equal(run(b,['get',id],1).error,'PROJECT_MISMATCH');
  await stop();
  await serve(b,false);
  assert.deepEqual(run(b,['search','zero delay']),[]);
  assert.equal(run(b,['get',id],1).error,'SOURCE_NOT_FOUND');
  assert.equal(run(b,['handoff','list']).items.length,0);
  assert.equal(run(b,['handoff','show',handoff],1).error,'SOURCE_NOT_FOUND');
  assert.equal(run(b,['fixes','--fixture','delay'],4).fixes.length,0);
  assert.equal(existsSync(join(scratch,'external-attempt')),false);
  console.log('Isolation, restart, approval, evidence and outbound guards passed.');
} finally {
  await stop();
  assert.equal(realpathSync.native(scratch),scratch);
  assert.equal(dirname(scratch),temp);
  rmSync(scratch,{recursive:true,force:true,maxRetries:3});
}
