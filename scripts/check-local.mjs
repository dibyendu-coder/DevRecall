import { readFile, readdir } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import assert from 'node:assert/strict';
import { credentialsFile } from '../dist/packages/geniffy/location.js';
import { buildServer } from '../dist/apps/api/server.js';
import { runtime } from '../dist/apps/api/runtime.js';

const {config,service}=runtime({});
service.assertProject('devrecall_project');
const api=buildServer(config,false,service,false);
const start=new Date().toISOString();
const rss=()=>Math.round(process.memoryUsage().rss/1048576*10)/10;
async function check() {
  const origin=await api.listen({host:'127.0.0.1',port:0});
  const get=async path=>{
    const response=await fetch(origin+path,{headers:{'x-devrecall-client':'cli',
      'x-devrecall-binding':config.binding.capability,'x-devrecall-project':service.identity.projectId},redirect:'error'});
    assert.ok(response.ok);
    return response.json();
  };
  assert.equal((await get('/health')).status,'ok');
  const readyMs=Math.round(process.uptime()*1000), initialMiB=rss();
  const times=[];
  for(let i=0;i<20;i++){
    const t=performance.now();
    assert.equal((await get('/health')).status,'ok');
    times.push(performance.now()-t);
  }
  times.sort((a,b)=>a-b);
  const identity=await get('/memory/connection');
  assert.ok(identity.restricted && identity.space==='devrecall_project');
  const reads=[];
  for(const [id,source] of [
    ['DR-d8e0bbfb-7439-496d-aea6-b7a83e185582','a1b426346ac040a59084aa0d96e14a88'],
    ['HO-15f7016c-03d8-452d-82db-86baa6216707','9da7f5e16a584c668433939940982e7a'],
    ['HO-0a050187-4b0b-47dd-be29-a0e1747ca075','17f6977e04fc42269c075b3973e825f9'],
  ]){
    const t=performance.now();
    const data=await get('/memory/records/'+id);
    assert.ok(data.sourceId===source && data.processing==='learned' && data.record.approval==='approved');
    if(id.startsWith('DR-')) assert.ok(service.receipts.matches(data.record));
    reads.push({id,ms:Math.round(performance.now()-t),revision:data.revision});
  }
  const afterMiB=rss();
  const key=parseEnv(await readFile(credentialsFile,'utf8')).GENIFFY_API_KEY;
  assert.ok(key);
  const files=await readdir('dist/web',{recursive:true,withFileTypes:true});
  for(const f of files.filter(x=>x.isFile())){
    const body=await readFile(f.parentPath+'/'+f.name,'utf8');
    assert.ok(!body.includes(key) && !/gnf_live_|GENIFFY_API_KEY|-----BEGIN PRIVATE KEY/.test(body));
  }
  const beforeClose=performance.now();
  await api.close();
  assert.equal(api.server.listening,false);
  console.log(JSON.stringify({start,readyMs,initialMiB,afterMiB,healthRequests:times.length,
    medianHealthMs:+((times[9]+times[10])/2).toFixed(2),maxHealthMs:+times.at(-1).toFixed(2),
    reads,bundleScan:'passed',closeMs:+(performance.now()-beforeClose).toFixed(2)},null,2));
}
try {await check();}
catch {console.error('Local read-only check failed. No raw provider data printed.');process.exitCode=1;}
finally {if(api.server.listening) await api.close();}
