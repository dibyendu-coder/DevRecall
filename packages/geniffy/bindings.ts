import { execFileSync } from 'node:child_process';
import { randomUUID, createHash } from 'node:crypto';
import { closeSync, lstatSync, mkdirSync, openSync, readFileSync, realpathSync, renameSync,
  unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, normalize, relative } from 'node:path';
import { z } from 'zod';
import { ActiveIdentity, Identity, ProjectId, PROJECT } from '../contracts/project.js';

const Binding = z.strictObject({
  root: z.string().refine(path => isAbsolute(path) && normalize(path) === path && !/[\x00-\x1f]/.test(path)),
  worktree: z.string().regex(/^\d+:\d+:\d+$/),
  identity: Identity,
  capability: z.uuidv4(),
});
export type Binding = Omit<z.infer<typeof Binding>, "identity"> & { identity: ActiveIdentity };
export const Provider = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('none') }),
  z.strictObject({ kind: z.literal('local') }),
  z.strictObject({
    kind: z.literal('geniffy'), space: z.string(),
    sealed: z.string().min(16).max(8192).regex(/^[A-Za-z0-9+/]+=*$/).optional(),
  }),
]);
const Project = Binding.omit({ identity: true }).extend({ projectId: ProjectId, provider: Provider })
  .refine(p => p.provider.kind === 'local' ? p.projectId !== PROJECT : p.provider.kind === 'none' ||
    Identity.safeParse({ projectId: p.projectId, space: p.provider.space }).success);
export type Project = z.infer<typeof Project>;
const Legacy = z.strictObject({ version: z.literal(1), bindings: z.array(Binding) });
const Registry = z.strictObject({
  version: z.literal(2), bindings: z.array(Project),
}).refine(({ bindings }) => {
  const unique = (key: (b: Project) => string) => new Set(bindings.map(key)).size === bindings.length;
  return unique(b => process.platform === 'win32' ? b.root.toLowerCase() : b.root) &&
    unique(b => b.worktree) && unique(b => b.projectId) &&
    unique(b => b.provider.kind === 'geniffy' ? b.provider.space.toLowerCase() : ':' + b.projectId) &&
    unique(b => b.capability);
});

export function worktree(cwd = process.cwd()) {
  let root = realpathSync.native(cwd);
  while (true) {
    const marker = lstatSync(join(root, '.git'), { bigint: true, throwIfNoEntry: false });
    if (marker) {
      if (!marker.isDirectory() && !marker.isFile()) throw Error('INVALID_WORKTREE');
      // Avoid looking up git.exe in the untrusted working directory on Windows.
      const output = execFileSync('git', ['-C', root, 'rev-parse', '--show-toplevel'], {
        cwd: dirname(process.execPath), windowsHide: true, timeout: 5000, encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, GIT_TERMINAL_PROMPT: '0' },
      }).replace(/\r?\n$/, '');
      if (realpathSync.native(output) !== root) throw Error('AMBIGUOUS_WORKTREE');
      const dir = lstatSync(root, { bigint: true });
      return { root, worktree: [dir.dev, dir.ino, marker.ino].join(':') };
    }
    if (dirname(root) === root) return undefined;
    root = dirname(root);
  }
}

function registry(home: string, root: string) {
  const folder = join(realpathSync.native(home), '.devrecall');
  const file = join(folder, 'projects.json');
  const rel = relative(root, folder);
  if (!rel || (!isAbsolute(rel) && rel.split(/[\\/]/)[0] !== '..')) throw Error('PROFILE_IN_REPOSITORY');
  for (const path of [folder, file]) {
    const info = lstatSync(path, { throwIfNoEntry: false });
    if (!info) return { file, state: Registry.parse({ version: 2, bindings: [] }) };
    if (path === folder ? !info.isDirectory() : !info.isFile() || info.nlink !== 1 || info.size > 1048576 ||
        (process.platform !== 'win32' && (info.mode & 0o077) !== 0)) throw Error('INVALID_PROFILE');
  }
  const raw = readFileSync(file, 'utf8');
  const parsed = z.discriminatedUnion('version', [Legacy, Registry]).parse(JSON.parse(raw));
  // Machine-owned format. Reject duplicate object keys even though JSON.parse would discard them.
  if (raw !== serialize(parsed)) throw Error('INVALID_REGISTRY');
  const state = parsed.version === 2 ? parsed : Registry.parse({
    version: 2,
    bindings: parsed.bindings.map(({ identity, ...base }) => ({
      ...base, projectId: identity.projectId, provider: { kind: 'geniffy', space: identity.space },
    })),
  });
  return { file, state };
}

function serialize(state: z.infer<typeof Registry> | z.infer<typeof Legacy>) {
  const body = JSON.stringify(state, null, 2) + '\n';
  if (Buffer.byteLength(body) > 1048576) throw Error('REGISTRY_FULL');
  return body;
}

export function resolveProject(cwd = process.cwd(), home = homedir()) {
  const repo = worktree(cwd);
  if (!repo || !lstatSync(home, { throwIfNoEntry: false })) return undefined;
  const { state } = registry(home, repo.root);
  const project = state.bindings.find(b => b.root === repo.root);
  if (project && project.worktree !== repo.worktree) throw Error('WORKTREE_CHANGED');
  return project;
}

export function geniffyBinding(project: Project): z.infer<typeof Binding> {
  const { provider, projectId, ...base } = project;
  if (provider.kind !== 'geniffy') throw Error('PROVIDER_DISABLED');
  return { ...base, identity: { projectId, space: provider.space } };
}

export function activeBinding(project: Project): Binding {
  if (project.provider.kind !== 'local') return geniffyBinding(project);
  const { root, worktree, capability, projectId } = project;
  return { root, worktree, capability, identity: { projectId, provider: 'local' } };
}

export function resolveBinding(cwd = process.cwd(), home = homedir()) {
  const project = resolveProject(cwd, home);
  return project && project.provider.kind !== 'none' ? activeBinding(project) : undefined;
}

export function isCurrent(project: Project, home: string) {
  try {
    const current = registry(home, project.root).state.bindings.find(b => b.root === project.root);
    return current?.capability === project.capability && current.worktree === project.worktree &&
      current.projectId === project.projectId && JSON.stringify(current.provider) === JSON.stringify(project.provider);
  } catch {
    return false;
  }
}

function update(cwd: string, home: string, change: (current: Project | undefined) =>
  Pick<Project, 'projectId' | 'provider'>) {
  const repo = worktree(cwd);
  if (!repo) throw Error('GIT_WORKTREE_REQUIRED');
  mkdirSync(home, { recursive: true, mode: 0o700 });
  const { file } = registry(home, repo.root);
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const lock = file + '.lock';
  const handle = openSync(lock, 'wx', 0o600);
  try {
    const { state } = registry(home, repo.root);
    const index = state.bindings.findIndex(b => b.root === repo.root);
    const current = state.bindings[index];
    if (current && current.worktree !== repo.worktree) throw Error('WORKTREE_CHANGED');
    const next = change(current);
    const rotate = current && current.provider.kind !== 'none' && next.provider.kind !== current.provider.kind;
    const project = Project.parse({ ...repo, capability: rotate ? randomUUID() : current?.capability ?? randomUUID(), ...next });
    if (current && JSON.stringify(current) === JSON.stringify(project)) return current;
    if (current) state.bindings[index] = project;
    else state.bindings.push(project);
    const temp = file + '.' + randomUUID();
    writeFileSync(temp, serialize(Registry.parse(state)), { mode: 0o600, flag: 'wx', flush: true });
    renameSync(temp, file);
    return project;
  } finally {
    closeSync(handle);
    unlinkSync(lock);
  }
}

export function initialize(projectId: string, provider: z.infer<typeof Provider>,
  cwd = process.cwd(), home = homedir(), switchProvider = false) {
  if (provider.kind === 'geniffy' && provider.sealed !== undefined) throw Error('INVALID_PROVIDER');
  return update(cwd, home, current => {
    if (!current) return { projectId, provider };
    if (current.projectId !== projectId) throw Error('PROJECT_MISMATCH');
    if (current.provider.kind === 'none') return { projectId, provider };
    if (current.provider.kind !== provider.kind && switchProvider) {
      if (current.provider.kind === 'geniffy' && current.provider.sealed) throw Error('REMOVE_CREDENTIAL_FIRST');
      return { projectId, provider };
    }
    if (current.provider.kind === 'local' && provider.kind === 'local') return current;
    if (current.provider.kind !== 'geniffy' || provider.kind !== 'geniffy' || current.provider.space !== provider.space) throw Error('PROJECT_MISMATCH');
    return current;
  });
}

export function setEnvelope(project: Project, sealed: string | undefined, cwd: string, home: string) {
  return update(cwd, home, current => {
    if (!current || current.provider.kind !== 'geniffy' || JSON.stringify(current) !== JSON.stringify(project)) {
      throw Error('PROJECT_CHANGED');
    }
    return { projectId: current.projectId, provider: { kind: 'geniffy', space: current.provider.space, sealed } };
  });
}

export function bindProject(input: Identity, cwd = process.cwd(), home = homedir()) {
  const { projectId, space } = Identity.parse(input);
  return geniffyBinding(update(cwd, home, current => {
    if (current) throw Error('ALREADY_BOUND');
    return { projectId, provider: { kind: 'geniffy', space } };
  }));
}

// Detect a stale port (including a pre-binding API) before sending the CLI capability or payload.
export function serverPin(binding: Binding) {
  return createHash('sha256').update(JSON.stringify(['api', binding.capability, binding.identity])).digest('hex');
}

export function dashboardCapability(binding: Binding) {
  return createHash('sha256').update('dashboard:' + binding.capability).digest('hex');
}
