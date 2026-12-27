import { z } from 'zod';

export const PROJECT = 'devrecall_project'; // Explicit historical identity only.
export const ProjectId = z.string().regex(/^[a-z][a-z0-9_-]{0,31}$/)
  .refine(id => !/^(con|prn|aux|nul|com\d|lpt\d|gnf_.*|sk-.*|gh[pousr]_.*|github_pat_.*)$/.test(id));
export const Identity = z.strictObject({
  projectId: ProjectId,
  space: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/)
    .refine(value => !/^(gnf_|sk-|gh[pousr]_|github_pat_)/i.test(value)),
}).refine(({ projectId, space }) => (projectId === PROJECT) === (space.toLowerCase() === PROJECT)
  && (projectId !== PROJECT || space === PROJECT));
export type Identity = z.infer<typeof Identity>;
export const LocalIdentity = z.strictObject({
  projectId: ProjectId.refine(id => id !== PROJECT), provider: z.literal('local'),
  space: z.never().optional(),
});
export const ActiveIdentity = z.union([Identity, LocalIdentity]);
export type ActiveIdentity = z.infer<typeof ActiveIdentity>;
