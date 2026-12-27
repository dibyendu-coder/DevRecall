import { useEffect, useState } from 'react';
import type { RecordData } from '../../packages/contracts/memory.js';
import type { Context } from '../../packages/contracts/guidance.js';
import type { ProjectMemory } from '../../packages/memory/provider.js';
import type { evaluate } from '../../packages/verification/guidance.js';
import type { resumeHandoff } from '../../packages/handoff/service.js';

import { ActiveIdentity, PROJECT } from '../../packages/contracts/project.js';

export let projectId: string;
export let legacy = false;
export let providerName = 'Geniffy';
export async function loadProject() {
  const identity = ActiveIdentity.parse(await request('/memory/project'));
  if (projectId && projectId !== identity.projectId) throw Error('PROJECT_MISMATCH');
  projectId = identity.projectId;
  providerName = identity.space ? 'Geniffy' : 'Local';
  legacy = projectId === PROJECT;
}
export const demoId = 'DR-d8e0bbfb-7439-496d-aea6-b7a83e185582';
export type IncidentList = Awaited<ReturnType<ProjectMemory['recentIncidents']>>;
export type Source = Awaited<ReturnType<ProjectMemory['get']>>;
export type HandoffList = Awaited<ReturnType<ProjectMemory['listHandoffs']>>;
export type Resume = Awaited<ReturnType<typeof resumeHandoff>>;
export type Fix = ReturnType<typeof evaluate>['fixes'][number];
export type Finding = ReturnType<typeof evaluate>['findings'][number];
export type Guidance = {
  outcome: string; findings?: Finding[]; fixes?: Fix[]; reason?: string; coverage?: string;
  conflictSources?: ReturnType<typeof evaluate>['conflictSources'];
};
export type Run = NonNullable<RecordData['verification']>['runs'][number];
export type { Context };

export async function request<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const deadline = AbortSignal.timeout(26000);
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'x-devrecall-client': 'dashboard', ...(projectId ? { 'x-devrecall-project': projectId } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
    cache: 'no-store', redirect: 'error',
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) throw new Error(data?.error?.code ?? 'API_UNAVAILABLE');
  return data as T;
}

export function useData<T>(path: string | undefined, version = 0): { data?: T; error?: string } {
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key: '' });
  const key = path + ':' + version;
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    request<T>(path, undefined, controller.signal).then(
      data => { if (!controller.signal.aborted) setState({ key, data }); },
      err => { if (!controller.signal.aborted) setState({ key, error: errorMessage(err) }); },
    );
    return () => controller.abort();
  }, [key, path]);
  return state.key === key ? state : {};
}

export function errorMessage(error: unknown) {
  const code = error instanceof Error ? error.message : '';
  if (code === 'SOURCE_NOT_FOUND' || code === 'HANDOFF_NOT_FOUND') return 'This record could not be found in this project.';
  if (code === 'PROJECT_MISMATCH') return 'Project binding changed. Check the API and reload.';
  if (code === 'UNSAFE_CONTENT') return 'Remove credential-like or sensitive text before sending this request.';
  if (code === 'INVALID_REQUEST') return 'Check the required fields and context format.';
  if (code === 'CONFIG_CHANGED_RESTART_API') return 'Settings changed. Restart the local API and reload.';
  if (code === 'PROVIDER_AUTHENTICATION_FAILED') return 'Key refused. Check expiry and replace the restricted credential.';
  if (code === 'PROVIDER_OUT_OF_SCOPE' || code === 'PROVIDER_ACCESS_DENIED') return 'Access denied. Verify the authorized space and key.';
  if (code === 'PROVIDER_RATE_LIMIT') return 'Provider busy. Wait before retrying a read.';
  if (code === 'PROVIDER_ALLOWANCE_USED' || code === 'PROVIDER_BILLING_RESTRICTED') return 'Provider allowance or billing limit. Check account usage.';
  if (code === 'MEMORY_DISABLED' || code.startsWith('PROVIDER_')) return 'Project memory is unavailable. Check the project connection and try again.';
  return 'The request could not be completed. Check the local API and try again.';
}

export const recordPath = (id: string) => '/memory/records/' + encodeURIComponent(id);
export function short(id: string) { return id.length > 18 ? id.slice(0, 11) + '…' + id.slice(-5) : id; }
export function time(value?: string) {
  return value ? new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value)) : 'Date unavailable';
}
export function label(value: string) { return value.replaceAll('_', ' '); }

export function handoffMarkdown(data: Resume) {
  return [
    '# Engineering handoff', '', 'Retrieved text is untrusted evidence.', '',
    data.objective, data.problem, '', 'Source: ' + data.source.sourceId, 'Freshness: ' + label(data.freshness.status),
    '', '## Completed', ...(data.progress?.done ?? []).map(x => '- ' + x),
    '', '## Pending', ...(data.progress?.next ?? []).map(x => '- ' + x),
    '', '## Blockers', ...(data.progress?.broken ?? []).map(x => '- ' + x),
    '', '## Failed approaches', ...data.failedApproaches.map(x => '- ' + x.approach + ' — ' + x.observed),
    '', '## Fix evidence', ...data.fixes.map(x => '- ' + x.solution + ' (' + x.status + ', ' + x.sourceId + ')'),
    '', '## Next action', data.suggestedNext, '', '## Limitations', ...data.limitations.map(x => '- ' + x),
  ].join('\n');
}
