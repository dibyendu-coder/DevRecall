import { it, expect, afterEach, vi } from 'vitest';
import { mkdtemp, copyFile, writeFile, rm, link } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildServer } from '../apps/api/server.js';
import { binding, legacy, cli } from './binding.js';
import { readConfig } from '../apps/api/config.js';
import { PROJECT } from '../packages/contracts/memory.js';
import { projectMemory } from '../packages/geniffy/index.js';
import { MemoryService } from '../packages/geniffy/service.js';
import { checkFields, hash } from '../packages/geniffy/safety.js';
import { profile, candidate } from '../packages/benchmark/agent.js';
import { readPair, reports } from '../packages/benchmark/reports.js';
import { counts, executeSnapshot, parseReceipt, verifyRepository } from '../packages/verification/repository.js';

const headers=cli;
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});

it('refuses wildcard and nonlocal binds',()=>{
  for(const HOST of ['0.0.0.0','::','192.0.2.1']) expect(()=>readConfig({HOST})).toThrow();
});

it('blocks rebinding, cross-site clients, oversized posts and request ID reflection',async()=>{
  const app=buildServer(readConfig({}, binding));
  try{
    for(const bad of [{host:'attacker.example'},{origin:'null'},{'sec-fetch-site':'cross-site'}]){
      const response=await app.inject({url:'/memory/benchmarks',headers:{...headers,...bad}});
      expect(response.statusCode).toBe(403);
      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    }
    const response=await app.inject({method:'POST',url:'/memory/search',
      headers:{...headers,'request-id':'sensitive-marker'},payload:{query:'x'.repeat(33000)}});
    expect(response.statusCode).toBe(413);
    expect(response.body).not.toContain('sensitive-marker');
    expect(response.headers['cache-control']).toBe('no-store');
  } finally {await app.close();}
});

it('bounds execution requests and never offers a remote repository runner',async()=>{
  const app=buildServer(readConfig({}, binding));
  try{
    for(let i=0;i<5;i++){
      const response=await app.inject({method:'POST',url:'/memory/verify',headers,payload:{root:'.',approveTests:true}});
      expect(response.statusCode).toBe(i===4?429:400);
    }
    expect((await app.inject({method:'POST',url:'/memory/verify-repo',headers,payload:{}})).statusCode).toBe(404);
  }finally{await app.close();}
});

it('recovers on the next read after the actual SDK request deadline on a stalled test transport',async()=>{
  const stub=vi.fn().mockImplementationOnce((_url:string,init:RequestInit)=>new Promise((_ok,reject)=>{
    init.signal!.addEventListener('abort',()=>reject(init.signal!.reason),{once:true});
  })).mockResolvedValueOnce(Response.json({limited:true,space:PROJECT}));
  vi.stubGlobal('fetch',stub);
  const app=buildServer(readConfig({}, binding),false,new MemoryService(legacy,projectMemory('test',legacy)));
  try {
    const first=await app.inject({headers,url:'/memory/connection'});
    expect(first.statusCode).toBe(504);
    expect(first.json().error.code).toBe('PROVIDER_TIMEOUT');
    expect((await app.inject({headers,url:'/memory/connection'})).statusCode).toBe(200);
    expect(stub).toHaveBeenCalledTimes(2);
  } finally {await app.close();}
},16000);

it('rejects secret-like property names as well as values',()=>{
  expect(()=>checkFields({dependencies:{gnf_live_synthetic_only:'example'}})).toThrow('UNSAFE_CONTENT');
});

it('keeps credentials, inherited commands and integrations out of agent configuration',()=>{
  vi.stubEnv('GENIFFY_API_KEY','synthetic-test');
  vi.stubEnv('NODE_OPTIONS','--inspect');
  vi.stubEnv('OPENCODE_CONFIG','foreign-config');
  const env=profile('sandbox');
  expect(JSON.stringify(env)).not.toMatch(/synthetic-test|foreign-config|--inspect/);
  expect(JSON.parse(env.OPENCODE_CONFIG_CONTENT)).toMatchObject({permission:{'*':'deny'},share:'disabled'});
});

it('refuses runnable agent statements, globals and accesses outside the expression language',()=>{
  for(const input of ['ms; process.exit(0)','ms.constructor','ms // skip','Math.max.call(ms)','ms=>ms','ms=0','ms[0]']){
    expect(()=>candidate(input)).toThrow();
  }
  expect(candidate('Math.max(1, ms)')).toContain('Math.max(1, ms)');
});

it('checks the recorded pairs and excludes baseline prompt contamination',async()=>{
  const {pairs,controls}=await reports();
  const accepted=pairs.filter(p=>p.complete);
  expect(accepted.length).toBeGreaterThan(0);
  const sessions=accepted.flatMap(p=>p.runs.map(r=>r.agent!.session));
  expect(new Set(sessions).size).toBe(sessions.length);
  expect(controls.length).toBeGreaterThanOrEqual(2);
  const pair=accepted[0];
  pair.runs.find(r=>r.arm==='baseline')!.agent!.promptDigest='0'.repeat(64);
  expect(readPair(pair).complete).toBe(false);
});

const options={source:'subject.mjs',test:'cases.mjs',runner:'node',approveTests:true};
it('blocks path, argument, shell and approval bypasses before loading a file',async()=>{
  for(const patch of [{test:'../cases.mjs'},{root:'../tmp'},{source:'C:\\input.mjs'},
    {test:'-r.mjs'},{test:'con.mjs'},{test:'cases.mjs & dir'},{command:'node'},
    {runner:'sh'},{approveTests:false},{root:'\\\\host\\share'}]){
    await expect(executeSnapshot({...options,root:'.',...patch})).rejects.toMatchObject({name:'ZodError'});
  }
});

it('rejects skipped tests, empty suites, forged footers and inconsistent exit codes',()=>{
  const tap='# tests 1\n# pass 1\n# fail 0\n# skipped 0\n# cancelled 0\n# todo 0\n';
  for(const bad of ['','ok',tap+tap,tap.replace('skipped 0','skipped 1'),tap.replaceAll('1','0')]){
    expect(()=>counts(bad,0)).toThrow();
  }
  expect(()=>counts(tap,1)).toThrow();
});

it('stops noisy or stalled trusted test processes and strips the parent environment',async()=>{
  const root=await mkdtemp(join(tmpdir(),'dr-limit-'));
  vi.stubEnv('GENIFFY_API_KEY','synthetic-test');
  try{
    await writeFile(join(root,options.source),'export const value=1;');
    const test=join(root,options.test);
    await writeFile(test,"import test from 'node:test'; test('env',()=>{if(process.env.GENIFFY_API_KEY)throw Error()});");
    expect((await executeSnapshot({...options,root})).passed).toBe(1);
    for(const program of ["console.log('a'.repeat(65536));","setInterval(()=>{},1000);"]){
      await writeFile(test,program);
      await expect(executeSnapshot({...options,root})).rejects.toThrow('RUNNER_FAILED');
    }
  }finally{await rm(root,{recursive:true,force:true});}
},20000);

it('executes approved Node snapshots, binds the evidence to both files and discards process output',async()=>{
  const baseRoot=await mkdtemp(join(tmpdir(),'dr-red-'));
  const root=await mkdtemp(join(tmpdir(),'dr-green-'));
  try{
    const fixture='benchmarks/fixtures/boundary';
    for(const dir of [baseRoot,root]){
      await copyFile(join(fixture,'cases.mjs'),join(dir,options.test));
      await copyFile(join(fixture,dir===root?'fixed.mjs':'base.mjs'),join(dir,options.source));
    }
    const {digest,...receipt}=await verifyRepository({...options,baseRoot,root},PROJECT);
    expect(receipt.red.exit).toBe(1);
    expect(receipt.green.passed).toBe(5);
    const body=JSON.stringify(receipt);
    expect(body).not.toContain(root);
    expect(body).not.toContain('page 1');
    expect(parseReceipt(body,digest,PROJECT).digest).toBe(hash(body));
    expect(()=>parseReceipt(body+' ',digest,PROJECT)).toThrow('RECEIPT_MISMATCH');
    await writeFile(join(root,options.test),'\n',{flag:'a'});
    await expect(verifyRepository({...options,baseRoot,root},PROJECT)).rejects.toThrow();
  }finally{
    for(const path of [root,baseRoot])await rm(path,{recursive:true,force:true});
  }
},20000);

it('rejects hard-linked implementation files',async context=>{
  const root=await mkdtemp(join(tmpdir(),'dr-links-'));
  try{
    await writeFile(join(root,options.source),'export const value=1;');
    try {await link(join(root,options.source),join(root,'alias.mjs'));}
    catch(error){
      if((error as NodeJS.ErrnoException).code==='EPERM') return context.skip('OS prohibits hard links');
      throw error;
    }
    await expect(executeSnapshot({...options,root})).rejects.toThrow('INVALID_FILE');
  }finally{await rm(root,{recursive:true,force:true});}
});
