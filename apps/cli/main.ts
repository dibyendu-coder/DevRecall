#!/usr/bin/env node
import { Command } from 'commander';
import manifest from '../../package.json' with { type: 'json' };
import { bindProject, activeBinding, resolveProject } from '../../packages/geniffy/bindings.js';
import { addMemoryCommands, boundHealth, localOrigin } from './memory.js';
import { Health } from '../../packages/contracts/index.js';
import { onboarding } from './onboarding.js';
import { doctor } from './doctor.js';

const program = new Command()
  .configureOutput({ writeErr: () => console.error('Invalid arguments. Use devrecall --help or the command’s --help.') })
  .name('devrecall')
  .description('DevRecall developer tools')
  .version(manifest.version);

program.command('version').description('Print DevRecall version').action(() => {
  console.log(manifest.version);
});

onboarding(program);
program.command('doctor')
  .description('Inspect runtime, worktree and credentials offline unless --check is supplied')
  .option('--check', 'Check local storage or verify Geniffy scope and cross-space denial')
  .option('--control-space <name>', 'Other disposable space for --check')
  .action(async ({ check, controlSpace }) => {
    if (controlSpace && !check) {
      console.error('Use --control-space with --check.');
      process.exitCode = 1;
      return;
    }
    if (!await doctor(manifest.engines.node, check, controlSpace)) process.exitCode = 1;
  });

const project = program.command('project').description('Manage this Git worktree binding');
project.command('bind').description('Register a unique local ID and dedicated space offline')
  .requiredOption('--id <id>').requiredOption('--space <space>')
  .action(({ id, space }) => {
    try {
      const binding = bindProject({ projectId: id, space });
      console.log('Bound project ' + binding.identity.projectId + ' locally. Geniffy scope unverified.');
    } catch {
      console.error('Binding failed. Check the Git worktree, ID, space and private registry for conflicts.');
      process.exitCode = 1;
    }
  });
project.command('status').description('Show the current binding without credentials')
  .action(() => {
    try {
      const project = resolveProject();
      if (project) return console.log(JSON.stringify(project.provider.kind === 'none'
        ? { projectId: project.projectId, provider: 'none' } : activeBinding(project).identity));
      console.error('Project unbound. Run devrecall project bind in a Git worktree.');
    } catch {
      console.error('Invalid worktree or project registry. Check the private profile.');
    }
    process.exitCode = 1;
  });

program.command('serve').description('Start the local API for this bound repository')
  .action(async () => { await import('../api/main.js'); });

program.command('status')
  .description('Check local API availability and provider configuration')
  .option('--url <origin>', 'API origin')
  .action(async ({ url }: { url: string }) => {
    try {
      const project = resolveProject();
      if (!project) {
        console.error('Project unbound. Run devrecall init in this Git worktree.');
        process.exitCode = 1;
        return;
      }
      console.log('Project: ' + project.projectId + ' | Provider: ' + project.provider.kind);
      if (project.provider.kind === 'none') return console.log('Memory disabled. No API required.');
      const origin = localOrigin(url ?? process.env.DEVRECALL_API_URL ?? 'http://127.0.0.1:3001');
      const binding = activeBinding(project);
      const { geniffy } = Health.parse(await boundHealth(origin, binding));
      console.log('Application: available');
      if (project.provider.kind === 'local') return console.log('Local database: use devrecall connection to check storage.');
      console.log('Geniffy credentials: ' + (geniffy.credentialsConfigured ? 'configured' : 'missing'));
      console.log('Geniffy project space: ' + (geniffy.projectSpaceConfigured ? 'configured' : 'missing'));
      console.log('Geniffy connectivity: ' + geniffy.connectivity);
    } catch {
      console.log('Application: unavailable. Check doctor, restart serve and verify DEVRECALL_API_URL.');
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
      const project = resolveProject();
      if (!project) throw Error('PROJECT_UNBOUND');
      console.log(JSON.stringify(await verifyRepository(options, project.projectId), null, 2));
    } catch {
      console.error('Verification failed. Check the project binding, approval, paths, runner and matching red/green tests.');
      process.exitCode = 1;
    }
  });

addMemoryCommands(program);
await program.parseAsync().catch(() => {
  console.error('Invalid command arguments');
  process.exitCode = 2;
});
