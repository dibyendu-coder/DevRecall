import { execFileSync } from 'node:child_process';
import { randomUUID, createHash } from 'node:crypto';
import { closeSync, lstatSync, mkdirSync, openSync, readFileSync, realpathSync, renameSync,
  unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, normalize, relative } from 'node:path';
import { z } from 'zod';
import { Identity } from '../contracts/project.js';

const Binding = z.strictObject({
  root: z.string().refine(path => isAbsolute(path) && normalize(path) === path && !/[\x00-\x1f]/.test(path)),
  worktree: z.string().regex(/^\d+:\d+:\d+$/),
  identity: Identity,
  capability: z.uuidv4(),
});
export type Binding = z.infer<typeof Binding>;
const Registry = z.strictObject({
  version: z.literal(1), bindings: z.array(Binding),
}).refine(({ bindings }) => {
  const unique = (key: (b: Binding) => string) => new Set(bindings.map(key)).size === bindings.length;
  return unique(b => process.platform === 'win32' ? b.root.toLowerCase() : b.root) &&
    unique(b => b.worktree) && unique(b => b.identity.projectId) &&
    unique(b => b.identity.space.toLowerCase()) && unique(b => b.capability);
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
  const folder = join(home, '.devrecall');
  const file = join(folder, 'projects.json');
  const rel = relative(root, folder);
  if (!rel || (!isAbsolute(rel) && rel.split(/[\\/]/)[0] !== '..')) throw Error('PROFILE_IN_REPOSITORY');
  for (const path of [folder, file]) {
    const info = lstatSync(path, { throwIfNoEntry: false });
    if (!info) return { file, state: Registry.parse({ version: 1, bindings: [] }) };
    if (path === folder ? !info.isDirectory() : !info.isFile() || info.nlink !== 1 || info.size > 1048576 ||
        (process.platform !== 'win32' && (info.mode & 0o077) !== 0)) throw Error('INVALID_PROFILE');
  }
  const raw = readFileSync(file, 'utf8');
  const state = Registry.parse(JSON.parse(raw));
  // Machine-owned format. Reject duplicate object keys even though JSON.parse would discard them.
  if (raw !== serialize(state)) throw Error('INVALID_REGISTRY');
  return { file, state };
}

function serialize(state: z.infer<typeof Registry>) {
  const body = JSON.stringify(state, null, 2) + '\n';
  if (Buffer.byteLength(body) > 1048576) throw Error('REGISTRY_FULL');
  return body;
}

export function resolveBinding(cwd = process.cwd(), home = homedir()) {
  const repo = worktree(cwd);
  if (!repo) return undefined;
  const { state } = registry(home, repo.root);
  const binding = state.bindings.find(b => b.root === repo.root);
  if (binding && binding.worktree !== repo.worktree) throw Error('WORKTREE_CHANGED');
  return binding;
}

export function bindProject(input: Identity, cwd = process.cwd(), home = homedir()) {
  const repo = worktree(cwd);
  if (!repo) throw Error('GIT_WORKTREE_REQUIRED');
  const binding = Binding.parse({ ...repo, identity: input, capability: randomUUID() });
  const { file } = registry(home, repo.root);
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const lock = file + '.lock';
  const handle = openSync(lock, 'wx', 0o600);
  try {
    const { state } = registry(home, repo.root);
    state.bindings.push(binding);
    const temp = file + '.' + randomUUID();
    writeFileSync(temp, serialize(Registry.parse(state)), { mode: 0o600, flag: 'wx', flush: true });
    renameSync(temp, file);
  } finally {
    closeSync(handle);
    unlinkSync(lock);
  }
  return binding;
}

// Detect a stale port (including a pre-binding API) before sending the CLI capability or payload.
export function serverPin(binding: Binding) {
  return createHash('sha256').update(JSON.stringify(['api', binding.capability, binding.identity])).digest('hex');
}

export function dashboardCapability(binding: Binding) {
  return createHash('sha256').update('dashboard:' + binding.capability).digest('hex');
}
