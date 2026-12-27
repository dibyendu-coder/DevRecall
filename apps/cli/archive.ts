import { lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { homedir } from 'node:os';
import type { Command } from 'commander';
import { resolveProject, isCurrent } from '../../packages/geniffy/bindings.js';
import { MemoryError } from '../../packages/memory/provider.js';
import { localDirectory } from '../../packages/memory/database.js';
import { archiveLimit, localMemory } from '../../packages/memory/local.js';

function archive(file?: string, digest?: string) {
  try {
    const project = resolveProject();
    if (project?.provider.kind !== 'local') throw new MemoryError(400, 'LOCAL_REQUIRED');
    const memory = localMemory(project);
    try {
      if (file === undefined) {
        const name = project.projectId + '-' + randomUUID() + '.json';
        const text = memory.exportRecords();
        if (text.includes(project.capability)) throw new MemoryError(400, 'UNSAFE_CONTENT');
        writeFileSync(join(localDirectory(project), name), text, { flag: 'wx', mode: 0o600, flush: true });
        console.log('Private export saved under ~/.devrecall/memory/' + name);
        return;
      }
      const info = lstatSync(file);
      if (!info.isFile() || info.nlink !== 1 || info.size > archiveLimit) throw new MemoryError(400, 'INVALID_ARCHIVE');
      const text = readFileSync(file, 'utf8');
      if (text.includes(project.capability)) throw new MemoryError(400, 'UNSAFE_CONTENT');
      if (digest !== undefined && process.env.DEVRECALL_ALLOW_WRITES !== 'true') throw new MemoryError(403, 'WRITES_DISABLED');
      if (!isCurrent(project, homedir())) throw new MemoryError(409, 'PROJECT_CHANGED');
      console.log(JSON.stringify(memory.importRecords(text, digest), null, 2));
    } finally { memory.close(); }
  } catch (error) {
    console.error(error instanceof MemoryError ? error.code : 'ARCHIVE_FAILED');
    process.exitCode = 1;
  }
}

export function archiveCommands(program: Command) {
  const local = program.command('local').description('Manage private offline backups');
  local.command('export').description('Save a scoped JSON archive in the private profile').action(() => archive());
  local.command('import <file>').description('Preview untrusted records before atomic import')
    .option('--approve <digest>', 'Confirm the exact reviewed archive with local writes enabled')
    .action((file, options) => archive(file, options.approve));
}
