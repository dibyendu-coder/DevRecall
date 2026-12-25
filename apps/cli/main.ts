#!/usr/bin/env node
import { Command } from 'commander';
import manifest from '../../package.json' with { type: 'json' };
import { Health } from '../../packages/contracts/index.js';
import { addMemoryCommands } from './memory.js';
import { doctor } from './doctor.js';

const program = new Command()
  .name('devrecall')
  .description('DevRecall developer tools')
  .version(manifest.version);

program.command('version').description('Print DevRecall version').action(() => {
  console.log(manifest.version);
});

program.command('doctor')
  .description('Check Node.js and local memory settings offline')
  .action(() => {
    if (!doctor(manifest.engines.node)) process.exitCode = 1;
  });

program.command('status')
  .description('Check local API availability and Geniffy configuration')
  .option('--url <origin>', 'API origin', process.env.DEVRECALL_API_URL || 'http://127.0.0.1:3001')
  .action(async ({ url }: { url: string }) => {
    try {
      const origin = new URL(url);
      if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password) {
        throw new Error('Invalid API origin');
      }
      const response = await fetch(new URL('/health', origin), {
        signal: AbortSignal.timeout(3000),
        redirect: 'error',
      });
      if (!response.ok) throw new Error('Health check failed');
      const { geniffy } = Health.parse(await response.json());
      console.log('Application: available');
      console.log('Geniffy credentials: ' + (geniffy.credentialsConfigured ? 'configured' : 'missing'));
      console.log('Geniffy project space: ' + (geniffy.projectSpaceConfigured ? 'configured' : 'missing'));
      console.log('Geniffy connectivity: ' + geniffy.connectivity);
    } catch {
      console.log('Application: unavailable');
      console.log('Geniffy credentials: unknown');
      console.log('Geniffy connectivity: unverified');
      process.exitCode = 1;
    }
  });

program.command('verify-repo')
  .description('Compare two reviewed flat Node ESM snapshots on this computer')
  .requiredOption('--base-root <directory>', 'Reviewed failing snapshot')
  .requiredOption('--root <directory>', 'Reviewed fixed snapshot')
  .requiredOption('--source <filename>', 'Implementation .mjs')
  .requiredOption('--test <filename>', 'Matching Node .mjs test')
  .requiredOption('--runner <profile>', 'node only')
  .option('--approve-tests', 'Authorize local execution of both reviewed snapshots')
  .option('--save-receipt', 'Approve saving sanitized local evidence only')
  .action(async options => {
    try {
      const {verifyRepository} = await import('../../packages/verification/repository.js');
      console.log(JSON.stringify(await verifyRepository(options), null, 2));
    } catch {
      console.error('Verification failed. Check approval, paths, runner and matching red/green tests.');
      process.exitCode = 1;
    }
  });

addMemoryCommands(program);
await program.parseAsync().catch(() => {
  console.error('Invalid command arguments');
  process.exitCode = 2;
});
