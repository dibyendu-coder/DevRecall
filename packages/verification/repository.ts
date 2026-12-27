import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { lstat, realpath, readFile, writeFile, mkdir, mkdtemp, rm, readdir } from 'node:fs/promises';
import { join, resolve, parse, relative } from 'node:path';
import { tmpdir, homedir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { hash, checkText } from '../geniffy/safety.js';
import { ProjectId } from '../contracts/project.js';
import { Revision } from '../contracts/memory.js';

const file = z.string().regex(/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,80}\.mjs$/)
  .refine(name => !/^(?:con|prn|nul|aux|com\d|lpt\d)\./i.test(name));
const root = z.string().min(1).max(512).refine(path =>
  !/^(?:[\\/]{2})|(?:^|[\\/])\.\.(?:[\\/]|$)|[\x00-\x1f]/.test(path));
const Selection = z.strictObject({
  root, source:file, test:file, runner:z.literal('node'), approveTests:z.literal(true),
});
const Comparison = Selection.extend({ baseRoot:root, saveReceipt:z.literal(true).optional() });
const args = ['--test','--test-reporter=tap','--experimental-test-isolation=none'];
const Snapshot = z.strictObject({
  id:z.uuid(), startedAt:z.iso.datetime(), elapsedMs:z.int().nonnegative(),
  revision:Revision, harness:Revision, exit:z.union([z.literal(0),z.literal(1)]),
  passed:z.int().nonnegative(), failed:z.int().nonnegative(),
}).refine(run=>run.exit===Number(run.failed>0) && run.passed+run.failed>0);
const Receipt = z.strictObject({
  project:ProjectId, origin:z.literal('local-node-test'), node:z.string().regex(/^v\d+\.\d+\.\d+$/),
  source:file, test:file, command:z.string(), red:Snapshot, green:Snapshot,
}).refine(r=>r.command===['node',...args,r.test].join(' ') &&
  r.red.exit===1 && r.green.exit===0 && r.red.revision!==r.green.revision &&
  r.red.harness===r.green.harness && r.red.passed+r.red.failed===r.green.passed);
export type LocalReceipt = z.infer<typeof Receipt> & { digest:string };

async function snapshot(input:z.infer<typeof Selection>) {
  const requested=resolve(input.root);
  const absolute=await realpath(requested);
  // Windows may return a differently cased parent directory for a normal file.
  if (absolute===parse(absolute).root || relative(requested,absolute)!=='' ||
    (await lstat(requested)).isSymbolicLink()) throw Error('INVALID_ROOT');
  if(input.source.toLowerCase()===input.test.toLowerCase()) throw Error('INVALID_SELECTION');
  const files:Record<string,Buffer>={};
  for(const name of [input.source,input.test]){
    checkText(name);
    const path=join(absolute,name);
    const info=await lstat(path);
    if(!info.isFile() || info.nlink!==1 || info.size>262144 || await realpath(path)!==path)
      throw Error('INVALID_FILE');
    files[name]=await readFile(path);
  }
  return files;
}

// Retain only Node TAP counters. A crash, missing/duplicate footer, skip or TODO
// cannot establish a successful run, even with a zero exit status.
export function counts(output:string, exit:number) {
  function field(key:string){
    const matches=[...output.matchAll(new RegExp('^# '+key+' (\\d+)\\r?$','gm'))];
    if(matches.length!==1) throw Error('INVALID_TAP');
    return Number(matches[0][1]);
  }
  const passed=field('pass'), failed=field('fail');
  if(!passed && !failed || passed+failed!==field('tests') || field('skipped') ||
    field('cancelled') || field('todo') || exit!==Number(failed>0)) throw Error('INVALID_TAP');
  return {passed,failed};
}

export async function executeSnapshot(raw:unknown) {
  const input=Selection.parse(raw);
  const files=await snapshot(input);
  const cwd=await mkdtemp(join(tmpdir(),'dr-node-'));
  try {
    for(const [name,bytes] of Object.entries(files)) await writeFile(join(cwd,name),bytes,{flag:'wx'});
    const startedAt=new Date().toISOString(), start=performance.now();
    let output:string, exit=0;
    try {
      output=(await promisify(execFile)(process.execPath,[...args,input.test],{
        cwd,env:{SystemRoot:process.env.SystemRoot},windowsHide:true,shell:false,
        timeout:5000,killSignal:'SIGKILL',maxBuffer:16384,encoding:'utf8',
      })).stdout;
    } catch(error){
      const e=error as {code?:number;killed?:boolean;stdout?:string};
      if(e.killed || e.code!==1 || !e.stdout) throw Error('RUNNER_FAILED');
      exit=e.code;
      output=e.stdout;
    }
    return Snapshot.parse({id:randomUUID(),startedAt,elapsedMs:Math.round(performance.now()-start),
      revision:hash(JSON.stringify(files)),harness:hash(JSON.stringify([input.test,files[input.test]])),
      exit,...counts(output,exit)});
  } finally {await rm(cwd,{recursive:true,force:true});}
}

const folder = (home: string, id: string) => join(home,'.devrecall','repository-receipts',ProjectId.parse(id));
export async function verifyRepository(raw:unknown, project: string, home = homedir()) {
  const directory = folder(home, project);
  const {baseRoot,saveReceipt,...selection}=Comparison.parse(raw);
  const red=await executeSnapshot({...selection,root:baseRoot});
  if(red.exit!==1) throw Error('EXPECTED_RED');
  const green=await executeSnapshot(selection);
  const receipt=Receipt.parse({project,origin:'local-node-test',node:process.version,
    source:selection.source,test:selection.test,command:['node',...args,selection.test].join(' '),red,green});
  const body=JSON.stringify(receipt), digest=hash(body);
  if(saveReceipt){
    await mkdir(directory,{recursive:true,mode:0o700});
    await writeFile(join(directory,digest+'.json'),body,{flag:'wx',mode:0o600});
  }
  return {...receipt,digest};
}

export function parseReceipt(text:string,digest:string,project:string):LocalReceipt {
  if(hash(text)!==digest) throw Error('RECEIPT_MISMATCH');
  const receipt=Receipt.parse(JSON.parse(text));
  if (receipt.project !== project) throw Error('PROJECT_MISMATCH');
  checkText(receipt.source);
  checkText(receipt.test);
  return {...receipt,digest};
}

export async function localReceipts(project: string, home = homedir()) {
  const directory = folder(home, project);
  const names=await readdir(directory).catch(error=>{
    if(error.code==='ENOENT') return [] as string[];
    throw error;
  });
  const receipts:LocalReceipt[]=[];
  for(const name of names.filter(x=>/^[a-f0-9]{64}\.json$/.test(x)).slice(-100)){
    const path=join(directory,name);
    const info=await lstat(path);
    if(!info.isFile() || info.size>4096) throw Error('INVALID_RECEIPT');
    receipts.push(parseReceipt(await readFile(path,'utf8'),name.slice(0,64),project));
  }
  return receipts.sort((a,b)=>b.green.startedAt.localeCompare(a.green.startedAt));
}
