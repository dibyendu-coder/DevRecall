import { PROJECT } from '../../packages/contracts/memory.js';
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
    const settings = readMemorySettings(process.env);
    const space = settings.GENIFFY_SPACE?.trim();
    const keyPresent = Boolean(settings.GENIFFY_API_KEY?.trim());
    console.log('DevRecall memory configuration: ' + (!space ? 'missing' :
      settings.GENIFFY_SPACE === PROJECT ? 'present' : 'unsupported project space'));
    console.log('Geniffy credentials: ' + (keyPresent ? 'present (unverified)' : 'missing'));
    if (!space || !keyPresent || settings.GENIFFY_SPACE !== PROJECT) {
      console.log('For shared memory, set GENIFFY_SPACE=devrecall_project and supply a restricted key through a private environment or user app.env file.');
    }
  } catch {
    readable = false;
    console.log('DevRecall memory configuration: unreadable');
    console.log('Geniffy credentials: unknown');
    console.log('Check access to the private DevRecall app.env file and run doctor again.');
  }
  console.log('Geniffy connectivity: unverified (offline check)');
  return supported && readable;
}
