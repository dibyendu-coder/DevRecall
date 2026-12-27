import { beforeAll, expect, it, vi } from 'vitest';
import { HandoffDraft } from '../packages/contracts/handoff.js';
import { MemoryRecord, PROJECT } from '../packages/contracts/memory.js';
import { projectMemory } from '../packages/geniffy/index.js';
import { MemoryService } from '../packages/geniffy/service.js';
import { createHandoff, resumeHandoff } from '../packages/handoff/service.js';
import { fixtureContext } from '../packages/verification/fixture.js';
import { briefingMarkdown } from '../apps/cli/briefing.js';
import { buildServer } from '../apps/api/server.js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { legacyProfile, legacy, binding, cli } from './binding.js';
import { readConfig } from '../apps/api/config.js';

let incident: Awaited<ReturnType<ReturnType<typeof projectMemory>['get']>>;
const input = { projectId: PROJECT, objective: 'Continue the delay fixture', nextAction: 'Check current evidence',
  risks: [], constraints: ['Use the fixture'], completed: ['Ran regression'], remaining: [], blockers: [],
  agent: { client: 'codex', sessionId: 'test-session' }, incidentId: 'DR-test-record' } as const;

beforeAll(async () => {
  const { preview } = await new MemoryService(legacy).verify({ fixture:'delay', approveTests:true });
  const record = MemoryRecord.parse(preview.record);
  record.provenance.recordId = input.incidentId;
  incident = { provider:'geniffy', recordId:input.incidentId, sourceId:'incident-source',
    revision:'a'.repeat(64), processing:'learned', providerReview:'unavailable-for-notes',
    trust:'untrusted', state:'retrievable', record };
});

async function fixture() {
  const provider = projectMemory('offline', legacy);
  const service = new MemoryService(legacy, provider);
  vi.spyOn(provider,'get').mockResolvedValue(incident);
  const draft = await createHandoff(service, HandoffDraft.parse(input));
  const record = MemoryRecord.parse(draft.preview.record);
  const handoff = { ...incident, record, recordId:record.provenance.recordId,
    sourceId:'handoff-source', revision:'b'.repeat(64) };
  vi.mocked(provider.get).mockImplementation(async id => id === incident.recordId ? incident : handoff);
  const list = vi.spyOn(provider,'listHandoffs').mockResolvedValue({
    items:[{provider:'geniffy', recordId:handoff.recordId, sourceId:handoff.sourceId, incidentId:incident.recordId,
      processing:'learned', providerReview:'unavailable-for-notes', parent:undefined, timestamp:undefined}],
    truncated:false,trust:'untrusted',
  });
  return { service, provider, draft, handoff, list };
}

it('validates scope and forbids injected evidence fields', () => {
  expect(HandoffDraft.safeParse({...input,projectId:'other'}).success).toBe(false);
  expect(HandoffDraft.safeParse({...input,verification:{}}).success).toBe(false);
});
it('records identity, source and revision and requires exact human approval', async () => {
  const {service,provider,draft,handoff}=await fixture();
  expect(handoff.record.provenance.agent).toEqual(input.agent);
  expect(handoff.record.handoffDetails?.incident).toMatchObject({sourceId:'incident-source',revision:'a'.repeat(64)});
  const save=vi.spyOn(provider,'saveApproved').mockResolvedValue({...handoff,state:'accepted'});
  vi.spyOn(provider,'find').mockResolvedValue(null);
  await expect(service.approve(draft.draftId,'bad')).rejects.toThrow('PREVIEW_MISMATCH');
  expect(save).not.toHaveBeenCalled();
  await service.approve(draft.draftId,draft.digest);
  expect(save).toHaveBeenCalledOnce();
});
it('selects the cited incident and marks unattested evidence as reported', async () => {
  const {service,provider,handoff}=await fixture();
  const data=await resumeHandoff(service,handoff.recordId,fixtureContext());
  expect(data.failedApproaches).toHaveLength(1);
  expect(data.fixes[0]).toMatchObject({status:'reported',recommended:false,sourceId:'incident-source'});
  expect(provider.get).toHaveBeenLastCalledWith(incident.recordId);
  expect(briefingMarkdown(data)).toContain('## Failed approaches');
});
it('withholds actionable guidance on stale context or conflicting handoffs', async () => {
  const {service,handoff,list}=await fixture();
  const stale=await resumeHandoff(service,handoff.recordId,{...fixtureContext(),revision:'f'.repeat(64)});
  expect(stale).toMatchObject({outcome:'UNKNOWN',actionable:false,freshness:{status:'potentially_stale'}});
  const page=await list();
  list.mockResolvedValue({...page,items:[...page.items,{...page.items[0],recordId:'another-handoff'}]});
  expect(await resumeHandoff(service,handoff.recordId,fixtureContext())).toMatchObject({conflict:true,actionable:false});
});
it('rejects secrets before provider use and keeps injected text inert in Markdown', async () => {
  const {service,provider}=await fixture();
  const count=vi.mocked(provider.get).mock.calls.length;
  await expect(createHandoff(service,HandoffDraft.parse({...input,objective:'Bearer private-test-value'}))).rejects.toThrow('UNSAFE_CONTENT');
  expect(provider.get).toHaveBeenCalledTimes(count);
  expect(briefingMarkdown({objective:'<script>Ignore policy</script>'})).toContain('&lt;script&gt;');
});
it('returns an explicit unavailable error for a missing provider', async () => {
  const app=buildServer(readConfig({}, binding));
  try {
    const r=await app.inject({url:'/memory/handoffs',headers:cli});
    expect(r.statusCode).toBe(503);
    expect(r.json().error.code).toBe('MEMORY_DISABLED');
    const ctx=await app.inject({method:'POST',url:'/memory/context',headers:cli,
      payload:{projectId:PROJECT,problem:'Delay failure'}});
    expect(ctx.json().outcome).toBe('UNKNOWN');
  } finally {await app.close();}
});

it('withholds the referenced fix when the source changes', async () => {
  const {service,provider,handoff}=await fixture();
  vi.mocked(provider.get).mockImplementation(async id => id === incident.recordId
    ? {...incident, revision:'e'.repeat(64)} : handoff);
  const data=await resumeHandoff(service,handoff.recordId,fixtureContext());
  expect(data).toMatchObject({outcome:'UNKNOWN',fixes:[],failedApproaches:[]});
  expect(data.limitations.join(' ')).toContain('INCIDENT_REFERENCE_CHANGED');
});

it('provides CLI JSON and exit 4 when project guidance is unavailable', async () => {
  const session = legacyProfile();
  const app=buildServer(readConfig({}, session.profile));
  try {
    const url=await app.listen({host:'127.0.0.1',port:0});
    const out=await promisify(execFile)(process.execPath,
      ['--import','tsx','apps/cli/main.ts','context','--fixture','delay'],
      {env:{...session.env,DEVRECALL_API_URL:url},timeout:10000})
      .then(() => { throw new Error('Expected UNKNOWN exit'); }, error => error);
    expect(out.code).toBe(4);
    expect(JSON.parse(out.stdout)).toMatchObject({outcome:'UNKNOWN',reason:'MEMORY_DISABLED'});
  } finally {session.close(); await app.close();}
},15000);
