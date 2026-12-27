import { resolveBinding } from '../../packages/geniffy/bindings.js';
import { readMemorySettings } from '../../packages/geniffy/location.js';

export function doctor(engine: string) {
  // The package declares a lower bound with optional patch precision.
  const [minimumMajor, minimumMinor, minimumPatch = 0] = engine.slice(2).split('.').map(Number);
  const [major, minor, patch] = process.versions.node.split('.').map(Number);
  const supported = major > minimumMajor || (major === minimumMajor &&
    (minor > minimumMinor || (minor === minimumMinor && patch >= minimumPatch)));
  console.log(`Node.js: ${process.versions.node} (${supported ? 'compatible' : 'unsupported'}, requires ${engine})`);
  if (!supported) console.log('Install a supported Node.js version and run devrecall doctor again.');

  let readable = true;
  try {
    const binding = resolveBinding();
    console.log('Project binding: ' + (binding?.identity.projectId ?? 'missing'));
    if (!binding) console.log('Run devrecall project bind in a Git worktree to enable project commands.');
    const settings = readMemorySettings(process.env);
    const space = settings.GENIFFY_SPACE?.trim();
    const keyPresent = Boolean(settings.GENIFFY_API_KEY?.trim());
    const mismatch = Boolean(binding && space && settings.GENIFFY_SPACE !== binding.identity.space);
    console.log('DevRecall memory configuration: ' + (!space ? 'missing' :
      mismatch ? 'space mismatch' : binding ? 'present' : 'present (unbound, inactive)'));
    console.log('Geniffy credentials: ' + (keyPresent ? 'present (unverified)' : 'missing'));
    if (mismatch || Boolean(space) !== keyPresent) readable = false;
    if (!space || !keyPresent || mismatch) {
      console.log('Supply the matching GENIFFY_SPACE and a restricted GENIFFY_API_KEY together in a private environment or user app.env.');
    }
  } catch {
    readable = false;
    console.log('DevRecall memory configuration: unreadable');
    console.log('Geniffy credentials: unknown');
    console.log('Check the Git worktree and private projects.json and app.env files and run doctor again.');
  }
  console.log('Geniffy connectivity: unverified (offline check)');
  return supported && readable;
}
