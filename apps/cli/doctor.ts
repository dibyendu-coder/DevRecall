import { resolveProject, worktree } from '../../packages/geniffy/bindings.js';
import { credentialFor } from '../../packages/geniffy/credentials.js';
import { localMemory } from '../../packages/memory/local.js';
import { MemoryError } from '../../packages/memory/provider.js';
import { diagnostic, verifyAccess } from './onboarding.js';

export async function doctor(engine: string, check = false, control?: string) {
  // The package declares a lower bound with optional patch precision.
  const [minimumMajor, minimumMinor, minimumPatch = 0] = engine.slice(2).split('.').map(Number);
  const [major, minor, patch] = process.versions.node.split('.').map(Number);
  const supported = major > minimumMajor || (major === minimumMajor &&
    (minor > minimumMinor || (minor === minimumMinor && patch >= minimumPatch)));
  console.log(`Node.js: ${process.versions.node} (${supported ? 'compatible' : 'unsupported'}, requires ${engine})`);
  if (!supported) console.log('Install a supported Node.js version and run devrecall doctor again.');

  try {
    const repo = worktree();
    console.log('Git worktree: ' + (repo ? 'detected' : 'missing'));
    const project = repo && resolveProject();
    console.log('Project binding: ' + (project?.projectId ?? 'missing'));
    if (!project) {
      console.log('Run devrecall init --id <id> --provider none in a Git worktree.');
      console.log('Geniffy credentials: missing active binding');
      console.log('Geniffy connectivity: unverified');
      return supported && !check;
    }
    console.log('Provider: ' + project.provider.kind);
    if (project.provider.kind === 'local') {
      console.log('Credentials: not required. Local SQLite storage is unencrypted.');
      if (!check) return supported;
      if (control) throw new MemoryError(400, 'INVALID_CONTROL_SPACE');
      const provider = localMemory(project);
      try {
        await provider.connect();
        console.log('SQLite integrity check passed. FTS5: ' + (provider.capabilities.fullText ? 'enabled' : 'unavailable'));
        return supported;
      } finally { provider.close(); }
    }
    if (project.provider.kind === 'none') {
      console.log('Memory disabled. Select geniffy with init to enable cloud diagnostics.');
      return supported && !check;
    }
    const { key, source } = credentialFor(project, process.env);
    console.log('Geniffy credentials: ' + source);
    console.log('Managed key: ' + (project.provider.sealed ? 'stored' : 'absent'));
    if (!key) console.log('Run devrecall credentials set or supply a private GENIFFY_SPACE and GENIFFY_API_KEY pair.');
    if (check && key) {
      const result = await verifyAccess(key, project.provider.space, control);
      console.log(result.message);
      return supported && result.ok;
    }
    console.log('Geniffy connectivity: unverified. Use doctor --check for a read-only scope probe.');
    return supported && !check;
  } catch (error) {
    if (error instanceof MemoryError) {
      console.error(error.code + ' ' + diagnostic(error.code));
      return false;
    }
    const code = error instanceof Error ? error.message : '';
    if (code === 'CREDENTIAL_SCOPE_MISMATCH') console.error('Credential space mismatch or incomplete process pair.');
    else if (code === 'SECURE_STORAGE_UNAVAILABLE') console.error('Cannot open protected key. Check Windows profile, binding and DPAPI.');
    else console.error('Check Git, the private registry, credential format and profile permissions.');
    console.log('Geniffy connectivity: unverified');
    return false;
  }
}
