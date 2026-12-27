import { createHash } from 'node:crypto';
import { MemoryError } from '../memory/provider.js';

export function hash(text: string) {
  return createHash('sha256').update(text).digest('hex');
}

const sensitive = /(?:gnf_|gh[pousr]_|github_pat_|sk-|AKIA|xox[baprs]-)[a-z0-9_-]{6,}|-----BEGIN|bearer\s+\S+|(?:password|api[_ -]?key|secret|token)\s*[:=]|[A-Z_][A-Z0-9_]{2,}=|:\/\/[^/\s]+:[^/\s]+@|[\w.+-]+@[\w.-]+\.\w+|[^\n]*\x60{3}|(?:^|\s)(?:function\s+\w+\s*\(|import\s+.+from\s+|export\s+(?:const|class)\s+)|[\x00-\x08\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/i;

export function checkText(text: string) {
  if (sensitive.test(text) || /[A-Za-z0-9_+/-]{35,}/g.test(text.replace(/\b(?:[\da-f]{64}|[\da-f]{40}|[\da-f]{8}-[\da-f-]{27,})\b/gi, ''))) {
    throw new MemoryError(400, 'UNSAFE_CONTENT');
  }
}

export function checkFields(value: unknown): void {
  if (typeof value === 'string') checkText(value);
  else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      checkText(key);
      checkFields(child);
    }
  }
}
