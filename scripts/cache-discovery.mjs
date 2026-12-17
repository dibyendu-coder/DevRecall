import { mkdtemp, readFile, writeFile, copyFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { profile, preflight, model } from '../packages/benchmark/agent.ts';

const run=promisify(execFile), digest=s=>createHash('sha256').update(s).digest('hex');
const frozen='benchmarks/cache', evidence=await mkdtemp(join(tmpdir(),'dr-cache-evidence-'));
console.log('Discovery evidence directory',evidence);
const cwd=await mkdtemp(join(tmpdir(),'dr-cache-discovery-'));
const files=['cache.mjs','cases.mjs','task.txt','protocol.md'];
const hashes={};
for(const file of files){
  hashes[file]=digest(await readFile(join(frozen,file)));
  if(file!=='protocol.md') await copyFile(join(frozen,file),join(cwd,file));
}
await mkdir(evidence,{recursive:true});
const report={startedAt:new Date().toISOString(),hashes,node:process.version,model,candidates:[]};
const persist=()=>writeFile(join(evidence,'discovery.json'),JSON.stringify(report,null,2)+'\n');
const suite=async()=>{
  const start=Date.now();
  let output='',exit=0;
  const args=['--test','--test-reporter=tap','cases.mjs'];
  try{output=(await run(process.execPath,args,{cwd,timeout:8000,maxBuffer:32768,env:{SystemRoot:process.env.SystemRoot}})).stdout;}
  catch(e){if(e.code!==1)throw Error('test execution failed');exit=1;output=e.stdout;}
  const tests=Array.from(output.matchAll(/^(not ok|ok) (\d+) - ([^\r\n]+)/gm),m=>({id:Number(m[2]),name:m[3],pass:m[1]==='ok'}));
  return {command:'node '+args.join(' '),at:new Date(start).toISOString(),ms:Date.now()-start,exit,tests,
    fingerprint:digest(JSON.stringify([digest(await readFile(join(cwd,'cache.mjs'))),hashes['cases.mjs']]))};
};
report.base=await suite();await persist();
if(report.base.tests.length!==7 || report.base.exit!==1)throw Error('Unexpected base');
report.version=await preflight(cwd);
const exe=join(process.env.APPDATA,'npm/node_modules/opencode-ai/bin/opencode.exe');
const source=await readFile(join(cwd,'cache.mjs'),'utf8');
let prompt=[await readFile(join(cwd,'task.txt'),'utf8'),source,await readFile(join(cwd,'cases.mjs'),'utf8'),
  'Return JSON only with a short engineering rationale in rationale and the complete replacement cache.mjs in code. No tools. The evaluator applies the change and executes tests.'].join('\n');
{ const number=1;
  const result=run(exe,['--pure','run','--format','json','--model',model,...(report.session?['--session',report.session]:[]),prompt],
    {cwd,env:profile(cwd),windowsHide:true,timeout:120000,maxBuffer:500000});
  result.child.stdin.end();
  const events=(await result).stdout.trim().split(/\r?\n/).map(x=>JSON.parse(x));
  if(events.some(e=>e.type==='error'||e.type==='tool_use')) throw Error('Unexpected agent event');
  const session=events[0]?.sessionID;
  if(!/^ses_[\w-]+$/.test(session)||(report.session && session!==report.session))throw Error('Invalid session');
  report.session=session;
  const answer=events.filter(e=>e.type==='text').map(e=>e.part.text).join('').trim();
  const fence=String.fromCharCode(96).repeat(3);
  const payload=answer.startsWith(fence) ? answer.slice(answer.indexOf("\n")+1,answer.lastIndexOf(fence)) : answer;
  const {code,rationale}=JSON.parse(payload);
  if(typeof code!=='string'||code.length>6000||typeof rationale!=='string'||rationale.length>2500)throw Error('Invalid proposal');
  // Human-readable proposal for local review before execution.
  await writeFile(join(evidence,'candidate-'+number+'.mjs'),code,{flag:'wx'});
  report.candidates.push({number,rationale,file:'cache.mjs',tokens:events.find(e=>e.type==='step_finish')?.part?.tokens?.total??null});
  await persist();
  console.log('Candidate ready for local review',number);

}
