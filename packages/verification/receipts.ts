import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { PROJECT, ProjectId } from '../contracts/project.js';
import type { RecordData } from '../contracts/memory.js';
import { hash } from '../geniffy/safety.js';

// A digest only. The incident itself must always be retrieved from Geniffy.
export class Receipts {
  private readonly directory: string;
  constructor(readonly projectId: string, home = homedir()) {
    const base = join(home, '.devrecall', 'receipts');
    this.directory = projectId === PROJECT ? base : join(base, ProjectId.parse(projectId));
  }

  private path(record: RecordData) {
    return join(this.directory, hash(JSON.stringify(record)));
  }

  attest(record: RecordData) {
    if (record.provenance.projectId !== this.projectId) throw Error('PROJECT_MISMATCH');
    mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    writeFileSync(this.path(record), '', { flag: 'wx', mode: 0o600 });
  }

  matches(record: RecordData) {
    return Boolean(record.provenance.projectId === this.projectId && record.kind === 'engineering' && record.verification &&
      record.approval === 'approved' && existsSync(this.path(record)));
  }
}
