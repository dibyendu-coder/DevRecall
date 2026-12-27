import { lstat, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { Revision } from '../contracts/memory.js';
import { PROJECT } from '../contracts/project.js';
import { parseReceipt } from '../verification/repository.js';

const number=z.int().nonnegative();
const test=z.object({stage:z.enum(['initial','candidate','final']),passed:number.max(4).nullable(),
  revision:Revision,exit:number.max(1)});
const run=z.object({
  arm:z.enum(['baseline','assisted']),startedAt:z.iso.datetime(),elapsedMs:number,tests:z.array(test).max(3),
  version:z.string().regex(/^\d+\.\d+\.\d+$/).optional(),
  error:z.enum(['setup','retrieval','opencode','expression','test','recheck'].flatMap(x=>[x,x+'-timeout'])).optional(),
  solved:z.boolean(),changed:number.max(1).optional(),failed:number.max(1).optional(),repeated:number.max(1).optional(),
  agent:z.object({session:z.string().regex(/^ses_[\w-]+$/),toolCalls:number,tokens:number.nullable(),promptDigest:Revision}).nullable(),
  memory:z.object({source:z.string().regex(/^[a-f0-9]{32}$/),firewall:z.literal('BLOCK'),elapsedMs:number,
    revision:Revision}).nullable(),
});
const report=z.object({id:z.uuid(),model:z.literal('openai/gpt-5.6-sol'),scenario:z.literal('Zero-delay fallback'),
  base:Revision,taskDigest:Revision,runs:z.array(run).min(1).max(2)});
export function readPair(raw:unknown) {
  const data=report.parse(raw);
  const [a,b]=data.runs;
  const complete=Boolean(b && a.arm!==b.arm && a.version===b.version &&
    a.agent?.session!==b.agent?.session && data.runs.every(r=>{
      const [initial,change,final]=r.tests;
      return !r.error && r.agent?.toolCalls===0 && r.changed!=null && r.failed!=null && r.repeated!=null &&
        initial?.stage==='initial' && initial.revision===data.base && initial.exit===1 &&
        change?.stage==='candidate' && final?.stage==='final' && change.revision===final.revision &&
        r.solved===(change.passed===4 && final.passed===4 && final.exit===0 && change.exit===0) &&
        (r.arm==='baseline' ? !r.memory && r.agent.promptDigest===data.taskDigest :
          r.memory && r.agent.promptDigest!==data.taskDigest);
    }));
  return {...data,complete};
}


async function json(path:string) {
  const stat=await lstat(path);
  if(!stat.isFile() || stat.size>65536) throw Error('INVALID_REPORT');
  return JSON.parse(await readFile(path,'utf8'));
}
export async function reports(root = process.cwd()) {
  const folder=join(root,'docs','verification');
  const dir=join(folder,'benchmarks');
  const names=(await readdir(dir)).filter(x=>z.uuid().safeParse(x.slice(0,-5)).success && x.endsWith('.json'));
  const pairs=[];
  for(const name of names.slice(0,100)){
    const data=readPair(await json(join(dir,name)));
    if(data.id+'.json'!==name) throw Error('INVALID_REPORT');
    pairs.push(data);
  }
  const raw=z.array(z.object({name:z.enum(['boundary','retry']),attempt:z.object({
    passed:number,failed:number,exit:z.literal(1),harness:Revision,
  }),receipt:z.looseObject({digest:Revision})})).parse(await json(join(folder,'controls.json')));
  const controls=raw.map(({name,attempt,receipt:{digest,...body}})=>{
    const {red,green}=parseReceipt(JSON.stringify(body),digest,PROJECT);
    if(attempt.harness!==red.harness) throw Error('INVALID_CONTROL');
    return {name,counts:[red,attempt,green].map(r=>r.passed+'/'+(r.passed+r.failed)),digest};
  });
  const suite=z.object({exit:z.number().int(),tests:z.array(z.object({pass:z.boolean()})).min(1)});
  const discovery=z.object({base:suite,candidates:z.array(z.object({result:suite}))})
    .parse(await json(join(folder,'cache-discovery','discovery.json')));
  return {discovery,pairs:pairs.sort((a,b)=>a.runs[0].startedAt.localeCompare(b.runs[0].startedAt)),controls,
    truncated:names.length>100};
}
