import { copyFile, mkdir } from 'node:fs/promises';

// The cache verifier checks these three reviewed inputs against pinned digests.
for (const file of [
  'benchmarks/cache/cache.mjs',
  'benchmarks/cache/cases.mjs',
  'docs/verification/cache-discovery/candidate-1.mjs',
]) {
  const destination = new URL('../dist/' + file, import.meta.url);
  await mkdir(new URL('.', destination), { recursive: true });
  await copyFile(new URL('../' + file, import.meta.url), destination);
}
