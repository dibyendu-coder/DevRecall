// Pass an absolute path to an isolated npm-installed DevRecall package directory.
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { realpathSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const pkg = process.argv[2];
assert.ok(isAbsolute(pkg));
const manifest = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
const cli = join(pkg, manifest.bin.devrecall);
assert.equal(readFileSync(cli, 'utf8').split(/\r?\n/)[0], '#!/usr/bin/env node');
const tempRoot = realpathSync.native(tmpdir());
const scratch = realpathSync.native(mkdtempSync(join(tempRoot, 'devrecall-installed-')));
assert.equal(dirname(scratch), tempRoot);
const home = join(scratch, 'user');
const a = join(scratch, 'One 東京', 'same');
const b = join(scratch, 'Two', 'same');
const c = join(scratch, 'Unconfigured');
const nested = join(a, 'src', 'deep dir');
const guard = join(scratch, 'guard.mjs');
const env = { USERPROFILE: home, HOME: home, PATH: process.env.PATH, SystemRoot: process.env.SystemRoot,
  TEMP: scratch, TMP: scratch, TMPDIR: scratch };
const args = ['--import', pathToFileURL(guard).href, cli];
const processes = [];
function run(cwd, input, code, match, extra = {}) {
  const result = spawnSync(process.execPath, [...args, ...input], {
    cwd, env: { ...env, ...extra }, timeout: 15000, encoding: 'utf8', windowsHide: true,
  });
  const output = result.stdout + result.stderr;
  assert.equal(result.status, code, input[0] + ' ' + (result.error?.code ?? result.signal ?? 'unexpected exit'));
  assert.ok(!output.includes('synthetic-canary') && !output.includes('capability'));
  assert.ok(match.test(output), input.join(' '));
  console.log(input.slice(0, 2).join(' '), '=>', code, match.source);
}
async function serve(cwd) {
  const probe = createServer();
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
  const port = String(probe.address().port);
  await new Promise(resolve => probe.close(resolve));
  const api = spawn(process.execPath, [...args, 'serve'], {
    cwd, env: { ...env, PORT: port }, windowsHide: true, stdio: 'ignore',
  });
  processes.push(api);
  const origin = 'http://127.0.0.1:' + port;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (api.exitCode !== null) throw Error('Installed API exited');
    const ready = await fetch(origin + '/health', { redirect: 'error' }).catch(() => null);
    if (ready?.ok) return { DEVRECALL_API_URL: origin };
    await delay(100);
  }
  throw Error('Installed API unavailable');
}
try {
  mkdirSync(home);
  writeFileSync(guard, `import { writeFileSync } from 'node:fs';
    const request = globalThis.fetch;
    globalThis.fetch = (url, options) => {
      if (new URL(url).hostname !== '127.0.0.1') {
        writeFileSync(new URL('./external-attempt', import.meta.url), '');
        throw Error('External request blocked');
      }
      return request(url, options);
    };`);
  for (const dir of [a, b, c]) {
    execFileSync('git', ['init', '-q', dir], { env, windowsHide: true });
    writeFileSync(join(dir, '.env'), 'GENIFFY_API_KEY=synthetic-canary\nGENIFFY_SPACE=devrecall_project');
  }
  mkdirSync(nested, { recursive: true });
  run(a, ['--version'], 0, new RegExp(manifest.version.replaceAll('.', '\\.')));
  run(a, ['--help'], 0, /project/);
  run(a, ['doctor'], 0, /Project binding: missing[\s\S]*credentials: missing/);
  assert.ok(!existsSync(join(home, '.devrecall')));
  run(a, ['project', 'bind', '--id', 'alpha', '--space', 'one'], 0, /Bound project alpha/);
  run(b, ['project', 'bind', '--id', 'beta', '--space', 'two'], 0, /Bound project beta/);
  run(nested, ['project', 'status'], 0, /"projectId":"alpha","space":"one"/);
  run(b, ['project', 'status'], 0, /"projectId":"beta","space":"two"/);
  run(a, ['doctor'], 1, /space mismatch/, { GENIFFY_API_KEY: 'synthetic-canary', GENIFFY_SPACE: 'two' });
  run(c, ['project', 'status'], 1, /unbound/);
  run(c, ['serve'], 1, /startup failed/);
  const [left, right] = await Promise.all([serve(nested), serve(b)]);
  run(a, ['status'], 0, /credentials: missing/, left);
  run(b, ['status'], 0, /credentials: missing/, right);
  run(b, ['get', 'record-one'], 1, /PROJECT_MISMATCH/, left);
  run(nested, ['get', 'record-one'], 1, /PROJECT_MISMATCH/, right);
  run(a, ['check', '--problem', 'timeout'], 4, /UNKNOWN[\s\S]*MEMORY_DISABLED/, left);
  run(c, ['search', 'timeout'], 1, /PROJECT_UNBOUND/, left);
  const init = ['init', '--id', 'gamma', '--provider', 'none'];
  run(c, init, 0, /Memory disabled/);
  run(c, init, 0, /Memory disabled/);
  run(c, ['status'], 0, /Memory disabled/);
  run(c, ['search', 'timeout'], 1, /MEMORY_DISABLED/, right);
  run(c, ['credentials', 'set', '--key', 'synthetic-canary'], 1, /Invalid arguments/);
  run(c, ['doctor'], 0, /Provider: none/);
  run(c, ['init', '--id', 'gamma', '--provider', 'unknown'], 1, /Choose local/);
  run(c, ['init', '--id', 'gamma', '--provider', 'geniffy', '--space', 'three', '--configure'], 1, /interactive terminal/);
  run(c, ['doctor', '--check'], 1, /credentials: missing/);
  run(c, ['credentials', 'set'], 1, /interactive terminal/);
  run(c, ['project', 'status'], 0, /"space":"three"/);
  assert.ok(!existsSync(join(scratch, 'external-attempt')));
  console.log('No external fetch attempted');
} finally {
  for (const api of processes) {
    if (api.exitCode === null && api.signalCode === null) {
      await new Promise(resolve => { api.once('exit', resolve); api.kill(); });
    }
  }
  assert.equal(realpathSync.native(scratch), scratch);
  rmSync(scratch, { recursive: true, force: true, maxRetries: 3 });
}
