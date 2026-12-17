import { dirname } from 'node:path';
import { safeError } from '../../packages/geniffy/client.js';
import { credentialsFile } from '../../packages/geniffy/location.js';
import { provisionKey } from './provision.js';

const target = process.argv[2];

async function provision() {
  if (target !== 'app' && target !== 'codex' && target !== 'opencode') throw new Error('Unknown client');
  if (process.argv[3] !== '--approved' || process.stdin.isTTY) throw new Error('Approval required');
  // Only the interactive PowerShell wrapper supplies the account key via stdin.
  process.stdin.setEncoding('utf8');
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  const state = await provisionKey(input.trim(), target, dirname(credentialsFile));
  console.log('Marker verified with restricted key. Processing state:', state);
  console.log('Restricted default identity and cross-space denial verified.');
}

provision().catch(error => {
  console.error('Provisioning incomplete.', safeError(error).code,
    'Check the local credential file and project key list before repeating.');
  process.exitCode = 1;
});
