import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { RecordData } from '../contracts/memory.js';
import { hash } from '../geniffy/safety.js';

// A digest only. The incident itself must always be retrieved from Geniffy.
export class Receipts {
  constructor(private readonly directory = join(homedir(), '.devrecall', 'receipts')) {}

  private path(record: RecordData) {
    return join(this.directory, hash(JSON.stringify(record)));
  }

  attest(record: RecordData) {
    mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    writeFileSync(this.path(record), '', { flag: 'wx', mode: 0o600 });
  }

  matches(record: RecordData) {
    return Boolean(record.kind === 'engineering' && record.verification &&
      record.approval === 'approved' && existsSync(this.path(record)));
  }
}
