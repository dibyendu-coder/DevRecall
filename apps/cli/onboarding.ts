import { randomBytes } from 'node:crypto';
import { archiveCommands } from './archive.js';
import type { Command } from 'commander';
import { initialize, resolveProject, type Project } from '../../packages/geniffy/bindings.js';
import { manageCredential } from '../../packages/geniffy/credentials.js';
import { checkIsolation, clientFor, safeError } from '../../packages/geniffy/client.js';

const hints: Record<string, string> = {
  LOCAL_BUSY: 'Database busy. Retry a read after the writer finishes.',
  LOCAL_CORRUPT: 'Stop local processes and restore a checked backup.',
  LOCAL_SQLITE_REQUIRED: 'Enable built-in SQLite. On Node 22.12 set NODE_OPTIONS=--experimental-sqlite.',
  PROVIDER_AUTHENTICATION_FAILED: 'Key refused. Check expiry or revocation and replace the restricted credential.',
  PROVIDER_ACCESS_DENIED: 'Check provider permissions and account restrictions.',
  PROVIDER_OUT_OF_SCOPE: 'Use a restricted key for the exact configured space.',
  RESTRICTED_PROJECT_KEY_REQUIRED: 'Expected a limited key and the configured space. Check the key with its owner.',
  PROVIDER_ALLOWANCE_USED: 'Check account usage and the allowance reset before saving again.',
  PROVIDER_BILLING_RESTRICTED: 'Check billing and API access with the provider.',
  PROVIDER_RATE_LIMIT: 'Wait before retrying a read. Check account rate limits.',
  ISOLATION_UNCONFIRMED: 'The control request was not denied. Stop and verify authorization.',
  INVALID_CONTROL_SPACE: 'Choose a different authorized control space.',
  MEMORY_DISABLED: 'Run devrecall doctor and configure the selected provider.',
  CONFIG_CHANGED_RESTART_API: 'Restart the API to use the updated settings.',
};

export function diagnostic(code: string) {
  return Object.hasOwn(hints, code) ? hints[code] : 'Check service availability and retry a read later.';
}

export async function verifyAccess(key: string, space: string, control?: string) {
  try {
    await checkIsolation(clientFor(key), space, control);
    return { ok: true, message: 'Restricted identity verified. Control space denied. Content and plan access untested.' };
  } catch (error) {
    const code = safeError(error).code;
    return { ok: false, message: code + ' — ' + diagnostic(code) };
  }
}

// Avoid readline's history and echo. Only accept a single line from an interactive terminal.
export async function maskedKey(input = process.stdin, output = process.stderr) {
  if (!input.isTTY || !output.isTTY) throw Error('TTY_REQUIRED');
  const raw = input.isRaw;
  output.write('Restricted Geniffy key (hidden, Ctrl+C cancels): ');
  input.setRawMode(true);
  try {
    return await new Promise<string>((resolve, reject) => {
      let key = '';
      const finish = (error?: string) => {
        // Stop the Windows console read before yielding back to the event loop.
        input.pause();
        input.off('data', onData);
        input.off('end', cancel);
        input.off('error', cancel);
        if (error) reject(Error(error));
        else resolve(key);
        key = '';
      };
      const cancel = () => finish('CANCELLED');
      const onData = (chunk: Buffer) => {
        for (const char of chunk.toString('utf8')) {
          if (char === '\x03' || char === '\x04' || char === '\x1b') return cancel();
          if (char === '\r' || char === '\n') return key ? finish() : cancel();
          if (char === '\x7f' || char === '\b') key = key.slice(0, -1);
          else if (/^[A-Za-z0-9_-]$/.test(char) && key.length < 1024) key += char;
          else return finish('INVALID_CREDENTIAL');
        }
      };
      input.once('end', cancel);
      input.once('error', cancel);
      input.on('data', onData);
    });
  } finally {
    input.pause();
    input.setRawMode(raw);
    if (input === process.stdin) input.unref();
    output.write('\n');
  }
}

async function configure(project: Project, operation: 'set' | 'replace' | 'remove') {
  if (project.provider.kind !== 'geniffy') throw Error('PROVIDER_DISABLED');
  if (operation === 'set' && project.provider.sealed) throw Error('ALREADY_CONFIGURED');
  if (operation === 'replace' && !project.provider.sealed) throw Error('CREDENTIAL_MISSING');
  const key = operation === 'remove' ? undefined : await maskedKey();
  manageCredential(project, operation, key);
  console.log(operation === 'remove' ? 'Removed the local managed credential. Remote key revocation is separate.'
    : 'Saved using Windows DPAPI. Run devrecall doctor --check to verify access.');
  console.log('Restart the API. Process credentials take precedence over managed credentials.');
}

function failed(error: unknown) {
  const messages: Record<string, string> = {
    GIT_WORKTREE_REQUIRED: 'Run init inside a Git worktree.',
    PROJECT_MISMATCH: 'Binding conflict. Check project status and the existing space.',
    REMOVE_CREDENTIAL_FIRST: 'Remove the managed key explicitly before switching.',
    PROJECT_CHANGED: 'Settings changed. Run doctor before trying again.',
    PROVIDER_DISABLED: 'Choose Geniffy with init --id <id> --provider geniffy --space <space> first.',
    ALREADY_CONFIGURED: 'A managed credential exists. Use credentials replace to change it.',
    CREDENTIAL_MISSING: 'No managed credential. Use credentials set or check your environment.',
    CANCELLED: 'Cancelled. Run doctor to inspect the binding and resume.',
    TTY_REQUIRED: 'Use an interactive terminal. Piped credentials are refused.',
    INVALID_CREDENTIAL: 'Invalid credential format. Paste only the restricted key.',
    SECURE_STORAGE_UNAVAILABLE: 'Windows DPAPI unavailable. Check the OS profile or use a private process environment.',
  };
  const code = error instanceof Error ? error.message : '';
  console.error(Object.hasOwn(messages, code) ? messages[code] :
    'Configuration failed. Check Git, unique ID and space, private profile permissions and registration lock.');
  process.exitCode = 1;
}

export function onboarding(program: Command) {
  archiveCommands(program);
  program.command('init').description('Register this worktree with local, none (memory disabled) or geniffy')
    .option('--id <id>', 'Local mode generates an ID if omitted').requiredOption('--provider <name>', 'local, none or geniffy')
    .option('--switch-provider', 'Explicitly change providers without transferring data')
    .option('--space <space>').option('--configure', 'Prompt for a missing managed key')
    .action(async ({ id, provider, space, configure: prompt, switchProvider }) => {
      try {
        if (provider !== 'geniffy' && provider !== 'none' && provider !== 'local') {
          console.error('Choose local, none (memory disabled) or geniffy.');
          process.exitCode = 1;
          return;
        }
        if (provider !== 'geniffy' && (space !== undefined || prompt)) throw Error('PROVIDER_DISABLED');
        if (provider === 'geniffy' && !space) throw Error('PROVIDER_DISABLED');
        if (provider === 'local') id ??= resolveProject()?.projectId ?? 'p-' + randomBytes(10).toString('hex');
        if (!id) throw Error('PROJECT_MISMATCH');
        const project = initialize(id, provider === 'geniffy' ? { kind: 'geniffy', space } : { kind: provider },
          undefined, undefined, switchProvider);
        console.log('Project ' + project.projectId + ' registered. Provider: ' + project.provider.kind);
        if (project.provider.kind === 'none') console.log('Memory disabled. Local project and snapshot commands are available.');
        else if (project.provider.kind === 'local') console.log('No credentials required. Run devrecall doctor --check, then devrecall serve.');
        else if (prompt && !project.provider.sealed) await configure(project, 'set');
        else console.log('Run devrecall doctor to inspect settings or credentials set to add a managed key.');
      } catch (error) { failed(error); }
    });

  const credentials = program.command('credentials').description('Manage the current project’s OS-protected key');
  for (const operation of ['set', 'replace', 'remove'] as const) {
    credentials.command(operation).description(operation + ' the managed credential for this project')
      .action(async () => {
        try {
          const project = resolveProject();
          if (!project) throw Error('PROVIDER_DISABLED');
          await configure(project, operation);
        } catch (error) { failed(error); }
      });
  }
}
