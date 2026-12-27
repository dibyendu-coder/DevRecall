import { existsSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { PROJECT, ProjectId } from '../contracts/project.js';
import type { RecordData } from '../contracts/memory.js';
import { hash } from '../geniffy/safety.js';

// A digest only. The incident itself must be retrieved from the selected provider.
export class Receipts {
  private readonly directory: string;
  constructor(readonly projectId: string, home = homedir(), private readonly backend: 'local' | 'geniffy' = 'geniffy') {
    const base = join(home, '.devrecall', backend === 'local' ? 'local-receipts' : 'receipts');
    this.directory = projectId === PROJECT ? base : join(base, ProjectId.parse(projectId));
  }

  private path(record: RecordData) {
    const file = join(this.directory, hash(JSON.stringify(record)));
    if (this.backend === 'local') {
      for (const path of [dirname(this.directory), this.directory, file]) {
        const info = lstatSync(path, { throwIfNoEntry: false });
        if (info && (path === file ? !info.isFile() || info.nlink !== 1 || info.size !== 0 : !info.isDirectory())) {
          throw Error('INVALID_RECEIPT_PATH');
        }
      }
    }
    return file;
  }

  attest(record: RecordData) {
    if (record.provenance.projectId !== this.projectId) throw Error('PROJECT_MISMATCH');
    const file = this.path(record);
    mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    writeFileSync(file, '', { flag: 'wx', mode: 0o600 });
  }

  matches(record: RecordData) {
    return Boolean(record.provenance.projectId === this.projectId && record.kind === 'engineering' && record.verification &&
      record.approval === 'approved' && existsSync(this.path(record)));
  }
}
