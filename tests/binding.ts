import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { PROJECT } from '../packages/contracts/project.js';
import { bindProject, dashboardCapability } from '../packages/geniffy/bindings.js';
import { clientHeaders } from '../apps/cli/memory.js';

export const legacy = { projectId: PROJECT, space: PROJECT };
export const binding = { identity: legacy, root: 'test', worktree: '1:2:3',
  capability: '135303a6-82f2-4657-bdd8-e92b3546209f' };
export const cli = clientHeaders(binding);
export const browser = { ...cli, 'x-devrecall-client': 'dashboard', 'x-devrecall-binding': dashboardCapability(binding) };

export function legacyProfile() {
  const home = mkdtempSync(join(tmpdir(), 'devrecall-profile-'));
  const profile = bindProject(legacy, process.cwd(), home);
  return {
    profile, headers: clientHeaders(profile),
    env: { USERPROFILE: home, HOME: home, PATH: process.env.PATH, SystemRoot: process.env.SystemRoot },
    close: () => rmSync(home, { recursive: true, force: true }),
  };
}
