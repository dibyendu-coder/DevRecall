import { expect, it } from 'vitest';
import { buildServer } from '../apps/api/server.js';
import { binding, browser } from './binding.js';
import { readConfig } from '../apps/api/config.js';

const host = '127.0.0.1:5173';
const dashboard = { host, ...browser, 'sec-fetch-site': 'same-origin' };

it('admits only scoped same-origin dashboard reads', async () => {
  const app = buildServer(readConfig({}, binding));
  try {
    const get = await app.inject({ url:'/memory/connection', headers:dashboard });
    expect(get.statusCode).toBe(503);
    expect(get.json().error.code).toBe('MEMORY_DISABLED');
    const body = { projectId:'devrecall_project', problem:'Delay failure', approach:'Different fallback' };
    const post = await app.inject({ method:'POST', url:'/memory/check',
      headers:{ ...dashboard, origin:'http://' + host }, payload:body });
    expect(post.json()).toMatchObject({outcome:'UNKNOWN',reason:'MEMORY_DISABLED'});
    for(const headers of [
      {...dashboard,origin:'http://127.0.0.1:9001'},
      {...dashboard,origin:'http://' + host,'sec-fetch-site':'cross-site'},
      {...dashboard,origin:'http://' + host,'x-devrecall-client':'cli'},
    ]) {
      const response = await app.inject({method:'POST',url:'/memory/check',headers,payload:body});
      expect(response.statusCode).toBe(403);
    }
  } finally { await app.close(); }
});

it('rejects browser access to all local write and execution entry points', async () => {
  const app = buildServer(readConfig({}, binding), false, undefined, true);
  try {
    for (const url of ['/memory/handoffs','/memory/drafts','/memory/drafts/test/approve','/memory/verify','/memory/briefing']) {
      const response = await app.inject({ method:'POST', url, headers:{...dashboard,origin:'http://' + host}, payload:{} });
      expect(response.statusCode).toBe(403);
    }
  } finally { await app.close(); }
});
