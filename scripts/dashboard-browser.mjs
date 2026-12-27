import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { buildServer } from '../dist/apps/api/server.js';
import { readConfig } from '../dist/apps/api/config.js';
import { runtime } from '../dist/apps/api/runtime.js';
import { reports } from '../dist/packages/benchmark/reports.js';

const captures = process.env.DEVRECALL_SCREENSHOTS || 'docs/verification/screenshots/phase-6';
const browserPath = process.env.DEVRECALL_BROWSER ||
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const {config, service} = runtime({});
service.assertProject('devrecall_project');
const api = buildServer(config, false, service);
const disabled = buildServer(readConfig({}, config.binding));
const pages = [
  ['', 'Overview'], ['memory', 'Engineering Memory'], ['firewall', 'Dead-End Firewall'],
  ['fixes', 'Verified Fixes'], ['handoffs', 'Agent Handoffs'], ['benchmarks', 'Benchmarks'], ['settings', 'Settings'],
];
const servers = [];
let browser;
async function site(server) {
  const apiOrigin = await server.listen({ host:'127.0.0.1',port:0 });
  const upstream={target:apiOrigin,changeOrigin:false};
  const web = await preview({
    configFile:'apps/web/vite.config.ts',
    preview:{ port:0,host:'127.0.0.1',proxy:{'/health':upstream,'/memory':upstream} },
  });
  servers.push(web);
  return web.resolvedUrls.local[0];
}
async function noOverflow(page, title) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true,title+' overflow');
}
async function shot(page,name) {
  await page.screenshot({ path:join(captures,name+'.png'), fullPage:true, animations:'disabled' });
}
async function cacheReplay(page, siteUrl, recordId, viewport) {
  await page.goto(siteUrl+'#memory/'+recordId);
  await page.getByText('Base fingerprint',{exact:true}).waitFor();
  await page.getByText('Geniffy source',{exact:true}).waitFor();
  assert.equal(await page.getByText('3/7 passed',{exact:true}).count(),2);
  for(const count of ['4/7 passed','7/7 passed']) await page.getByText(count,{exact:true}).waitFor();
  await noOverflow(page,'cache incident '+viewport);
  await shot(page,'cache-incident-'+viewport);
  await page.getByRole('link',{name:'Evaluate recorded approaches'}).click();
  const picker=page.getByLabel('Recorded approach');
  await picker.waitFor();
  const approaches=await picker.locator('option').allTextContents();
  assert.equal(approaches.length,3);
  for(const [index,approach] of approaches.slice(1).entries()){
    await picker.selectOption({label:approach});
    await page.getByRole('button',{name:'Evaluate approach'}).click();
    await page.getByText('BLOCK',{exact:true}).waitFor();
    await page.getByRole('heading',{name:'Verified alternative'}).first().waitFor();
    await page.getByText(index===0?'3/7 passed':'4/7 passed',{exact:true}).first().waitFor();
    await noOverflow(page,'cache firewall '+viewport);
    await shot(page,'cache-firewall-'+(index+1)+'-'+viewport);
  }
  console.log('Verified both live cache firewall decisions and incident evidence on '+viewport+'.');
}
try {
  await mkdir(captures,{recursive:true});
  const live=await site(api);
  const offline=await site(disabled);
  browser=await chromium.launch({ executablePath:browserPath,headless:true });
  const desk=await browser.newContext({viewport:{width:1440,height:960},permissions:['clipboard-read','clipboard-write']});
  const page=await desk.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const measured=(await reports()).pairs.filter(p=>p.complete);
  assert.ok(measured.length>0);
  const denied=await fetch(live+'memory/demo-context',{headers:{'x-devrecall-client':'cli'}});
  assert.equal(denied.status,404);
  await page.goto(live);
  await page.getByRole('button',{name:'Geniffy Connected'}).waitFor();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Skip to content');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'main');
  await page.getByRole('link',{name:/Zero delay is replaced/}).first().waitFor();
  await page.getByText('codex → opencode',{exact:true}).waitFor();
  await shot(page,'overview-desktop');
  await page.getByRole('link',{name:'Engineering Memory',exact:true}).click();
  await page.getByRole('searchbox').fill('Zero delay is replaced by the default timeout');
  const searching=page.waitForResponse(response=>response.url().endsWith('/memory/search'));
  await page.getByRole('button',{name:'Search',exact:true}).click();
  const searchResponse=await searching;
  const hits=await searchResponse.json();
  assert.ok(searchResponse.ok() && Array.isArray(hits) && hits.some(hit=>hit.recordId.startsWith('DR-')),
    'Live search did not return an incident: HTTP '+searchResponse.status()+' '+JSON.stringify(hits));
  await page.getByRole('heading',{name:'Search results'}).waitFor();
  await page.getByRole('link',{name:/Zero delay is replaced/}).click();
  await page.getByRole('heading',{name:'Controlled fixture execution'}).waitFor();
  await page.getByRole('button',{name:'Copy record ID'}).click();
  assert.match(await page.evaluate(()=>navigator.clipboard.readText()), /^DR-/);
  await shot(page,'memory-desktop');
  await page.goto(live+'#firewall/demo');
  await page.waitForFunction(()=>document.querySelectorAll('textarea')[1]?.value.length>0);
  await page.getByRole('button',{name:'Evaluate approach'}).click();
  await page.getByText('BLOCK',{exact:true}).waitFor();
  await page.getByRole('heading',{name:'Verified alternative'}).waitFor();
  await shot(page,'firewall-desktop');
  if (process.env.DEVRECALL_CACHE_RECORD) {
    await cacheReplay(page,live,process.env.DEVRECALL_CACHE_RECORD,'desktop');
  }
  await page.getByRole('link',{name:'Verified Fixes',exact:true}).click();
  for(const count of ['2/4 passed','3/4 passed','4/4 passed']) await page.getByText(count,{exact:true}).waitFor();
  await page.getByRole('heading',{name:'Local repository receipts'}).waitFor();
  await page.getByText('Local trust only').waitFor();
  await shot(page,'fixes-desktop');
  await page.getByRole('link',{name:'Agent Handoffs',exact:true}).click();
  await page.getByRole('button',{name:'Copy Markdown'}).waitFor();
  await page.getByText('opencode · Return handoff',{exact:true}).waitFor();
  await shot(page,'handoffs-desktop');
  await page.getByRole('button',{name:'Copy Markdown'}).click();
  assert.match(await page.evaluate(()=>navigator.clipboard.readText()), /^# Engineering handoff/);
  await page.getByRole('button',{name:'Copy JSON'}).click();
  assert.equal(JSON.parse(await page.evaluate(()=>navigator.clipboard.readText())).trust,'untrusted');
  for(const [route,title] of pages) {
    await page.goto(live+(route?'#'+route:''));
    await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();
    await noOverflow(page,title);
  }
  await page.goto(live+'#benchmarks');
  await page.getByText('Deterministic controls',{exact:true}).waitFor();
  const {discovery}=await reports();
  const cachePanel=page.getByRole('heading',{name:'Cache invalidation investigation'}).locator('..').locator('..');
  for (const trial of [discovery.base,...discovery.candidates.map(c=>c.result)]) {
    await cachePanel.getByText(trial.tests.filter(t=>t.pass).length+'/'+trial.tests.length+' tests passed · exit '+trial.exit,{exact:true}).first().waitFor();
  }
  for(const [index,pair] of measured.entries()){
    await page.getByLabel('Select paired trial').selectOption(String(index));
    const steps=pair.runs.every(r=>r.solved) ?
      pair.runs.find(r=>r.arm==='baseline').changed-pair.runs.find(r=>r.arm==='assisted').changed : 'unavailable';
    await page.getByText('Steps saved · '+steps,{exact:true}).waitFor();
    for(const run of pair.runs){
      const column=run.arm==='baseline'?0:1;
      for(const [label,value] of [['Elapsed',(run.elapsedMs/1000).toFixed(3)+' s'],
        ['Reported tokens',String(run.agent.tokens??'Unavailable')],['Firewall',run.memory?.firewall??'Off']]){
        const cell=page.getByRole('rowheader',{name:label,exact:true}).locator('..').locator('td').nth(column);
        assert.equal(await cell.innerText(),value);
      }
    }
  }
  await page.getByLabel('Select paired trial').selectOption('0');
  await shot(page,'benchmarks-desktop');
  await page.goto(offline+'#firewall');
  await page.getByLabel('Engineering problem').fill('Zero delay is replaced by the default timeout');
  await page.getByLabel('Proposed approach').fill('Clamp negative delays');
  await page.getByRole('button',{name:'Evaluate approach'}).click();
  await page.getByText('UNKNOWN',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Geniffy Unavailable'}).waitFor();
  assert.deepEqual(errors,[]);
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await mobile.goto(live);
  for(const [route,title] of pages) {
    if(route){
      await mobile.getByRole('button',{name:'Menu',exact:true}).click();
      await mobile.getByRole('navigation').getByRole('link',{name:title,exact:true}).click();
    }
    await mobile.getByRole('heading',{name:title,exact:true,level:1}).waitFor();
    await noOverflow(mobile,title);
  }
  await mobile.goto(live+'#benchmarks');
  await mobile.getByText('Deterministic controls',{exact:true}).waitFor();
  await noOverflow(mobile,'measured benchmark');
  await shot(mobile,'benchmarks-mobile');
  await mobile.goto(live);
  await mobile.getByText('codex → opencode',{exact:true}).waitFor();
  await shot(mobile,'overview-mobile');
  await mobile.goto(live+'#firewall/demo');
  await mobile.waitForFunction(()=>document.querySelectorAll('textarea')[1]?.value.length>0);
  await mobile.getByRole('button',{name:'Evaluate approach'}).click();
  await mobile.getByText('BLOCK',{exact:true}).waitFor();
  await noOverflow(mobile,'mobile firewall result');
  await shot(mobile,'firewall-mobile');
  if (process.env.DEVRECALL_CACHE_RECORD) {
    await cacheReplay(mobile,live,process.env.DEVRECALL_CACHE_RECORD,'mobile');
  }
  console.log('Passed 7 desktop and 7 mobile routes, live search/detail, BLOCK, fix evidence, handoff copying, measured pairs, proxy rejection and disabled provider.');
} finally {
  await browser?.close();
  for(const web of servers) await new Promise((resolve,reject)=>web.httpServer.close(error=>error?reject(error):resolve()));
  await Promise.all([api.close(),disabled.close()]);
}
