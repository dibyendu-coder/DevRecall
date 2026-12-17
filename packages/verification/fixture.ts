import { hash } from '../geniffy/safety.js';

// Only these reviewed TypeScript sources may enter the temporary execution directory.
export const implementations = {
  base: 'export const delay = (ms?: number) => ms || 250;',
  attempt: 'export const delay = (ms?: number) => Math.max(0, ms || 250);',
  solution: 'export const delay = (ms?: number) => Math.max(0, ms ?? 250);',
};

export const harness = `
import { delay } from './delay.mts';
const cases: [number | undefined, number][] = [[0, 0], [undefined, 250], [15, 15], [-1, 0]];
const failed = cases.flatMap(([input, expected], index) => delay(input) === expected ? [] : [index]);
console.log(JSON.stringify({ total: cases.length, failed }));
process.exitCode = failed.length ? 1 : 0;
`;

export const problem = 'Zero delay is replaced by the default timeout';
export const approaches = {
  base: 'Default delay with logical OR',
  attempt: 'Clamp negative delays after logical OR fallback',
  solution: 'Use nullish fallback before clamping negative delays',
};

export function fingerprint(source: string) {
  return hash(JSON.stringify({ 'delay.mts': source, 'regression.mts': harness }));
}

export function fixtureContext() {
  return {
    revision: fingerprint(implementations.base),
    files: ['delay.mts'],
    component: 'delay',
    framework: 'Node',
    dependencies: { node: process.version },
    environment: process.platform + '-' + process.arch,
  };
}
