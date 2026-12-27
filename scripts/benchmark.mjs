import { mkdtemp, writeFile, rm, mkdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { runtime } from '../apps/api/runtime.ts';
import { PROJECT } from '../packages/contracts/memory.ts';
import { hash } from '../packages/geniffy/safety.ts';
import { advise } from '../packages/verification/guidance.ts';
import { fixtureContext, fingerprint, implementations, problem, harness } from '../packages/verification/fixture.ts';
import { model, task, candidate, preflight, propose } from '../packages/benchmark/agent.ts';

const incident = 'DR-d8e0bbfb-7439-496d-aea6-b7a83e185582';
const source = 'a1b426346ac040a59084aa0d96e14a88';
const stamp = () => new Date().toISOString();
const ms = start => Math.round(performance.now()-start);

async function recall() {
  const {service} = runtime({});
  service.assertProject(PROJECT);
  const known = await service.memory.get(incident);
  if (known.sourceId !== source || !service.receipts.matches(known.record)) throw Error('UNTRUSTED_SOURCE');
  const approach = known.record.failedApproaches[0].approach;
  const result = await advise(service,{projectId:PROJECT,problem,approach,context:fixtureContext()});
  const fix = result.fixes.find(f=>f.recommended && f.sourceId===source);
  if (result.outcome !== 'BLOCK' || !fix || !fix.evidence || result.truncated ||
    fix.evidence.runs[1].run.revision !== fingerprint(implementations.attempt)) throw Error('NO_CURRENT_EVIDENCE');
  const evidence = {failed:approach, decision:result.outcome, alternative:fix.solution,
    passed:fix.evidence.runs.map(x=>x.run.passed)};
  return {context:'\n<memory>'+JSON.stringify(evidence)+'</memory>',
    log:{source,incident,revision:known.revision, firewall:result.outcome}};
}

async function suite(cwd, code, stage) {
  await writeFile(join(cwd,'delay.mts'),code);
  await writeFile(join(cwd,'regression.mts'),harness);
  const startedAt=stamp(), start=performance.now();
  const result=await promisify(execFile)(process.execPath,['--no-warnings','--experimental-strip-types','regression.mts'],
    {cwd,env:{SystemRoot:process.env.SystemRoot},timeout:5000,maxBuffer:4096,windowsHide:true})
    .then(x=>({...x,code:0}),e=>{if(e.code!==1)throw e;return e;});
  const parsed=result.stdout ? JSON.parse(result.stdout) : null;
  if (parsed && (parsed.total!==4 || result.code!==Number(parsed.failed.length>0))) throw Error('BAD_REPORT');
  return {stage,startedAt,elapsedMs:ms(start),revision:fingerprint(code),exit:result.code,
    passed:parsed ? 4-parsed.failed.length : null, failedCases:parsed?.failed ?? null};
}

const sessions=new Set();
async function trial(arm) {
  const cwd=await mkdtemp(join(tmpdir(),'dr-trial-'));
  const row={arm,startedAt:stamp(),tests:[],agent:null,memory:null,solved:false};
  let stage='setup', start=performance.now();
  try {
    row.version=await preflight(cwd);
    row.startedAt=stamp();
    start=performance.now();
    const base=await suite(cwd,implementations.base,'initial');
    row.tests.push(base);
    if(base.passed!==2 || base.exit!==1) throw Error('BASE');
    let context='';
    if(arm==='assisted'){
      stage='retrieval';
      const before=performance.now();
      const result=await recall();
      row.memory={...result.log,elapsedMs:ms(before)};
      context=result.context;
    }
    stage='opencode';
    const response=await propose(cwd,context);
    row.agent=response.log;
    if(sessions.has(row.agent.session)) throw Error('REUSED_SESSION');
    sessions.add(row.agent.session);
    stage='expression';
    const code=candidate(response.answer);
    stage='test';
    const result=await suite(cwd,code,'candidate');
    row.tests.push(result);
    row.changed=Number(result.revision!==base.revision);
    row.failed=row.changed*Number(result.exit!==0);
    row.repeated=row.failed*Number(result.revision===fingerprint(implementations.attempt));
    stage='recheck';
    const clean=await mkdtemp(join(tmpdir(),'dr-final-'));
    try {
      const final=await suite(clean,await readFile(join(cwd,'delay.mts'),'utf8'),'final');
      row.tests.push(final);
      row.solved=final.revision===result.revision && result.passed===4 && final.passed===4 && final.exit===0;
    } finally {await rm(clean,{recursive:true,force:true});}
  } catch(e) {
    row.error=stage;
    if(e.killed) row.error+='-timeout';
  } finally {
    row.elapsedMs=ms(start);
    row.finishedAt=stamp();
    await rm(cwd,{recursive:true,force:true});
  }
  console.log(arm,row.error ?? (row.solved?'passed':'failed'),row.elapsedMs,'ms');
  return row;
}

const reverse=process.argv.includes('--reverse');
const report={id:randomUUID(),scenario:'Zero-delay fallback',model,node:process.version,
  platform:process.platform+'-'+process.arch,taskDigest:hash(task),base:fixtureContext().revision,runs:[]};
const folder='docs/verification/benchmarks';
await mkdir(folder,{recursive:true});
const path=join(folder,report.id+'.json');
for(const arm of reverse?['assisted','baseline']:['baseline','assisted']){
  const run=await trial(arm);
  report.runs.push(run);
  await writeFile(path,JSON.stringify(report,null,2)+'\n',{flag:report.runs.length===1?'wx':'w'});
  if(run.error){process.exitCode=1;break;}
}
console.log(path);
