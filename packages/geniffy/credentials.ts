import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { type Project, setEnvelope } from './bindings.js';
import { readMemorySettings } from './location.js';

export interface Protection {
  protect(value: string, scope: string): string;
  unprotect(blob: string, scope: string): string;
}

// Send both values through anonymous pipes. Only the fixed script appears in argv.
// ProtectedData is the OS implementation. No key material is stored by DevRecall.
function dpapi(action: 'Protect' | 'Unprotect', input: string, scope: string) {
  const root = process.env.SystemRoot;
  if (process.platform !== 'win32' || !root || !isAbsolute(root)) throw Error('SECURE_STORAGE_UNAVAILABLE');
  const exe = join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const script = [
    "$ErrorActionPreference='Stop'",
    'Add-Type -AssemblyName System.Security',
    '$bytes=[Convert]::FromBase64String([Console]::ReadLine())',
    '$scope=[Convert]::FromBase64String([Console]::ReadLine())',
    '$mode=[Security.Cryptography.DataProtectionScope]::CurrentUser',
    '$result=[Security.Cryptography.ProtectedData]::' + action + '($bytes,$scope,$mode)',
    '[Console]::Write([Convert]::ToBase64String($result))',
  ].join('\n');
  const data = action === 'Protect' ? Buffer.from(input).toString('base64') : input;
  const result = spawnSync(exe, ['-NoProfile', '-NonInteractive', '-NoLogo', '-Command', script], {
    input: data + '\n' + Buffer.from(scope).toString('base64') + '\n',
    cwd: root, windowsHide: true, encoding: 'utf8', timeout: 12000, maxBuffer: 16384,
    env: { SystemRoot: root, WINDIR: root, PATH: join(root, 'System32') },
  });
  if (result.status !== 0 || !/^[A-Za-z0-9+/]+=*$/.test(result.stdout)) {
    throw Error('SECURE_STORAGE_UNAVAILABLE');
  }
  return action === 'Protect' ? result.stdout : Buffer.from(result.stdout, 'base64').toString('utf8');
}

export const windowsProtection: Protection = {
  protect: (value, scope) => dpapi('Protect', value, scope),
  unprotect: (blob, scope) => dpapi('Unprotect', blob, scope),
};

function reference(project: Project) {
  if (project.provider.kind !== 'geniffy') throw Error('PROVIDER_DISABLED');
  return JSON.stringify(['DevRecall/geniffy/v1', project.projectId, project.provider.space,
    project.root, project.worktree, project.capability]);
}

function validate(key: string) {
  if (!/^[A-Za-z0-9_-]{8,1024}$/.test(key)) throw Error('INVALID_CREDENTIAL');
  return key;
}

export function manageCredential(project: Project, operation: 'set' | 'replace' | 'remove',
  value: string | undefined, cwd = process.cwd(), home = homedir(), protection = windowsProtection) {
  const scope = reference(project);
  if (project.provider.kind !== 'geniffy') throw Error('PROVIDER_DISABLED');
  if (operation === 'set' && project.provider.sealed) throw Error('ALREADY_CONFIGURED');
  if (operation !== 'set' && !project.provider.sealed) throw Error('CREDENTIAL_MISSING');
  if (operation === 'remove') return setEnvelope(project, undefined, cwd, home);
  const key = validate(value ?? '');
  const blob = protection.protect(key, scope);
  if (protection.unprotect(blob, scope) !== key) throw Error('SECURE_STORAGE_UNAVAILABLE');
  return setEnvelope(project, blob, cwd, home);
}

export function credentialFor(project: Project, env: NodeJS.ProcessEnv,
  home = homedir(), protection = windowsProtection) {
  const { provider } = project;
  if (provider.kind !== 'geniffy') return { source: 'disabled' };
  const explicit = env.GENIFFY_API_KEY !== undefined || env.GENIFFY_SPACE !== undefined;
  if (!explicit && provider.sealed) {
    const key = validate(protection.unprotect(provider.sealed, reference(project)));
    return { source: 'Windows DPAPI', key };
  }
  if (!explicit && env.DEVRECALL_USE_LEGACY_APP_ENV !== 'true') return { source: 'missing' };
  const settings = readMemorySettings(env, home);
  const key = settings.GENIFFY_API_KEY;
  const space = settings.GENIFFY_SPACE;
  if (!space && !key) return { source: 'missing' };
  if (!key || space !== provider.space) throw Error('CREDENTIAL_SCOPE_MISMATCH');
  return { source: explicit ? 'process environment' : 'legacy app.env (opt-in)', key: validate(key) };
}
