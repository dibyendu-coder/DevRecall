import { randomUUID } from 'node:crypto';
import type { Command } from 'commander';
import { activeBinding, resolveProject, serverPin, type Binding } from '../../packages/geniffy/bindings.js';
import { PROJECT, RecordId, type RecordData } from '../../packages/contracts/memory.js';
import { fixtureContext, problem } from '../../packages/verification/fixture.js';
import { cacheContext, cacheProblem } from '../../packages/verification/cache.js';
import { readFile } from 'node:fs/promises';
import { diagnostic } from './onboarding.js';
import { briefingMarkdown } from './briefing.js';

export function syntheticIncident(): RecordData {
  const recordId = 'DR-' + randomUUID();
  const revision = '0'.repeat(40);
  return {
    version: 1, kind: 'synthetic', approval: 'pending',
    description: 'Synthetic duration fixture replaces a zero delay with the default.',
    provenance: {
      recordId, projectId: PROJECT, taskId: 'duration-zero', symptomFingerprint: 'zero-delay',
      agent: { client: 'devrecall-cli', sessionId: randomUUID() },
      recordedAt: new Date().toISOString(), baseRevision: revision, relatedRecordIds: [],
    },
    failedApproaches: [{
      id: 'clamp', approach: 'Clamp negative values', expected: 'Preserve zero',
      observed: 'Zero still replaced', testId: 'delay-zero', exitCode: 1, diffDigest: '0'.repeat(64),
    }],
    successfulFix: 'Use a nullish fallback in the synthetic fixture.',
    evidence: [{ kind: 'synthetic', testId: 'delay-zero', expectedOutcome: 'Zero is preserved' }],
    decisions: [{ choice: 'Accept zero', reason: 'Immediate scheduling', revisitWhen: 'Delay policy changes' }],
    handoff: { done: ['Identified fallback'], next: ['Check negative delays'], broken: [],
      targetRevision: revision, activeRecordIds: [recordId] },
  };
}

export function localOrigin(url: string) {
  const origin = new URL(url);
  if (origin.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname) ||
      origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw Error();
  return origin;
}

export async function boundHealth(origin: URL, binding: Binding) {
  const response = await fetch(new URL('/health', origin), {
    signal: AbortSignal.timeout(3000), redirect: 'error',
  });
  if (!response.ok || response.headers.get('x-devrecall-pin') !== serverPin(binding)) {
    throw Error('PROJECT_MISMATCH');
  }
  return response.json();
}

export function clientHeaders(binding: Binding) {
  return { 'x-devrecall-client': 'cli', 'x-devrecall-project': binding.identity.projectId,
    'x-devrecall-binding': binding.capability };
}

async function call(path: string, body?: unknown, format = 'json', fixture = false) {
  let project;
  try {
    project = resolveProject();
  } catch {
    console.error(JSON.stringify({ error: 'INVALID_PROJECT_CONFIGURATION' }));
    process.exitCode = 1;
    return;
  }
  const guidance = ['check', 'fixes', 'advise', 'context'].includes(path);
  if (!project || project.provider.kind === 'none') {
    const hint = 'Run devrecall init --provider local or configure Geniffy explicitly.';
    if (guidance) console.log(JSON.stringify({ outcome: 'UNKNOWN', incomplete: true, reason: 'MEMORY_DISABLED', hint }));
    else console.error(JSON.stringify({ error: project ? 'MEMORY_DISABLED' : 'PROJECT_UNBOUND', hint }));
    process.exitCode = guidance ? 4 : 1;
    return;
  }
  const binding = activeBinding(project);
  const { projectId } = binding.identity;
  if (path === 'drafts' && !fixture && project.provider.kind !== 'local') {
    console.error('Incident capture requires local memory.');
    process.exitCode = 1;
    return;
  }
  if (fixture && projectId !== PROJECT && (project.provider.kind !== 'local' || path === 'drafts')) {
    console.error(JSON.stringify({ error: 'LEGACY_FIXTURE_ONLY' }));
    process.exitCode = 1;
    return;
  }
  const recovery = path.endsWith('/approve')
    ? 'Approval unconfirmed. Check the record and revision before staging another preview.' : undefined;
  if (guidance) body = { ...body as object, projectId };
  try {
    const origin = localOrigin(process.env.DEVRECALL_API_URL || 'http://127.0.0.1:3001');
    await boundHealth(origin, binding);
    const response = await fetch(new URL('/memory/' + path, origin), {
      method: body ? 'POST' : 'GET',
      headers: { ...clientHeaders(binding), ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined, redirect: 'error', signal: AbortSignal.timeout(60000),
    });
    const data = await response.json();
    if (!response.ok) {
      const code = data?.error?.code;
      const error = typeof code === 'string' && /^[A-Z_]{2,48}$/.test(code) ? code : 'MEMORY_REQUEST_FAILED';
      const hint = error.startsWith('PROVIDER_') || error.startsWith('LOCAL_') || error === 'MEMORY_DISABLED' ? diagnostic(error) : undefined;
      console.error(JSON.stringify({ error, hint, recovery }));
      process.exitCode = 1;
      return;
    }
    console.log(format === 'markdown' ? briefingMarkdown(data) : JSON.stringify(data, null, 2));
    if (data.outcome === 'BLOCK') process.exitCode = 2;
    if (data.outcome === 'WARN') process.exitCode = 3;
    if (data.outcome === 'UNKNOWN') process.exitCode = 4;
  } catch (error) {
    console.error(JSON.stringify({ error: error instanceof Error && error.message === 'PROJECT_MISMATCH'
      ? 'PROJECT_MISMATCH' : 'LOCAL_API_UNAVAILABLE', recovery }));
    process.exitCode = 1;
  }
}

function validId(value: string) {
  if (!RecordId.safeParse(value).success) throw new Error('Invalid identifier');
  return value;
}

export function addMemoryCommands(program: Command) {
  const handoff = program.command('handoff').description('Stage and inspect project handoffs');
  handoff.command('create <file>').description('Stage a handoff from a local JSON input')
    .action(async file => call('handoffs', JSON.parse(await readFile(file, 'utf8'))));
  handoff.command('list').description('List up to ten project handoffs')
    .option('--incident <id>').action(({ incident }) =>
      call('handoffs' + (incident ? '?incident=' + validId(incident) : '')));
  handoff.command('show <id>').description('Retrieve a stored handoff by record ID')
    .action(id => call('handoffs/' + validId(id)));
  program.command('resume <id>').description('Brief from a chosen handoff and its cited incident')
    .option('--fixture <name>', 'Use current delay fixture context')
    .option('--context <json>').option('--format <format>', 'json or markdown', 'json')
    .action((id, options) => call('handoffs/' + validId(id) + '/resume', { context: readContext(options) },
      readFormat(options.format), Boolean(options.fixture)));
  program.command('verify').description('Run a reviewed fixture and stage a private preview')
    .requiredOption('--fixture <name>', 'Approved suite (delay or cache)')
    .requiredOption('--approve-tests', 'Allow the fixed local executions')
    .action(options => call('verify', options, 'json', true));
  for (const command of ['check', 'fixes', 'advise', 'context']) {
    program.command(command).description('Query project evidence for ' + command)
      .option('--fixture <name>', 'Load the delay fixture context')
      .option('--problem <text>').option('--approach <text>')
      .option('--handoff <id>', 'Use a chosen handoff with the context command')
      .option('--context <json>', 'Files, revision, component, dependencies, framework and environment')
      .option('--format <format>', 'json or markdown', 'json')
      .action(options => {
        if (options.handoff) {
          if (command !== 'context') throw new Error('Use context for a handoff');
          return call('handoffs/' + validId(options.handoff) + '/resume', { context: readContext(options) },
            readFormat(options.format), Boolean(options.fixture));
        }
        return call(command, {
          problem: options.problem ?? (options.fixture === 'cache' ? cacheProblem : options.fixture ? problem : undefined),
          approach: options.approach, context: readContext(options),
        }, readFormat(options.format), Boolean(options.fixture));
      });
  }
  program.command('connection').description('Check the selected provider').action(() => call('connection'));
  program.command('search <query>').description('Search project memory')
    .option('--coverage', 'Include provider limits and conflicting source references')
    .action((query, { coverage }) => call('search', { query, coverage }));
  program.command('get <id>').description('Read an incident by record ID')
    .action(id => call('records/' + validId(id)));
  program.command('processing <id>').description('Check record status')
    .action(id => call('records/' + validId(id) + '/status'));
  program.command('incident <file>').description('Preview a local pending engineering record from JSON')
    .action(async file => call('drafts', { action: 'create', record: JSON.parse(await readFile(file, 'utf8')) }));
  program.command('submit-synthetic').description('Preview a synthetic draft for human review')
    .action(() => call('drafts', { action: 'create', record: syntheticIncident() }, 'json', true));
  program.command('approve <draftId> <digest>').description('Approve the exact reviewed change')
    .action((id, digest) => call('drafts/' + validId(id) + '/approve', { confirmation: 'approve', digest }));
}

function readContext(options: { fixture?: string; context?: string }) {
  if (options.fixture && !['delay', 'cache'].includes(options.fixture)) throw new Error('Unknown fixture');
  if (options.context) return JSON.parse(options.context);
  return options.fixture === 'cache' ? cacheContext() : options.fixture ? fixtureContext() : {};
}

function readFormat(value: string) {
  if (value !== 'json' && value !== 'markdown') throw new Error('Unknown format');
  return value;
}
