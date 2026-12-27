import { useEffect, useState, type FormEvent } from 'react';
import { legacy, providerName, demoId, projectId, recordPath, request, errorMessage, useData, short, time, label, handoffMarkdown,
  type Context, type Finding, type Guidance, type HandoffList, type IncidentList, type Resume, type Source } from './data.js';
import { Copy, Evidence, FixDetails, KeyValue, Panel, Pill, SourceLine, State } from './ui.js';

type Feed<T> = { data?: T; error?: string };
const demoLink = '#firewall/demo';
export function PageTitle({ title, description, action }: {title:string; description:string; action?:React.ReactNode}) {
  return <header className="page-title"><div><h1>{title}</h1><p>{description}</p></div>{action}</header>;
}
function Summary({ source }: {source:Source}) {
  const {record}=source;
  return <a className="record-row" href={'#memory/' + source.recordId}>
    <span className="record-symbol" aria-hidden="true">◎</span>
    <span className="row-main"><strong>{record.description}</strong><small><code>{short(source.recordId)}</code> · {record.provenance.agent.client}</small></span>
    <Pill tone={record.verification && !source.imported ? 'green' : ''}>{source.imported ? 'Imported' : record.verification ? 'Execution evidence' : label(record.kind)}</Pill>
    <span className="chevron" aria-hidden="true">›</span>
  </a>;
}
function FeedRows({ feed, retry }: {feed:Feed<IncidentList>;retry:()=>void}) {
  if (!feed.data) return <State error={feed.error} retry={retry}/>;
  if (!feed.data.items.length) return <State empty="No engineering records in this project." />;
  return <>{feed.data.items.map(item => <IncidentRow key={item.recordId} id={item.recordId}/>)}</>;
}
function IncidentRow({ id }: { id:string }) {
  const source = useData<Source>(recordPath(id));
  return source.data ? <Summary source={source.data}/> : <State error={source.error}/>;
}
function HandoffRow({ id, active=false, receiver='' }: {id:string;active?:boolean;receiver?:string}) {
  const source=useData<Source>('/memory/handoffs/' + encodeURIComponent(id));
  if (!source.data) return <State error={source.error}/>;
  const record=source.data.record;
  return <a className={'timeline-row ' + (active ? 'active' : '')} href={'#handoffs/' + id} aria-current={active?'true':undefined}>
    <span aria-hidden="true" className="timeline-dot"/>
    <span className="row-main"><span className="line"><strong>{record.provenance.agent.client}{receiver ? ' → '+receiver : (record.handoffDetails?.parent ? ' · Return handoff' : '')}</strong>
      <small>{time(record.provenance.recordedAt)}</small></span><span>{record.handoffDetails?.objective}</span><code>{short(id)}</code></span>
    <span className="chevron" aria-hidden="true">›</span>
  </a>;
}
function Timeline({ feed, selected, retry }: {feed:Feed<HandoffList>;selected?:string;retry:()=>void}) {
  if (!feed.data) return <State error={feed.error} retry={retry}/>;
  if (!feed.data.items.length) return <State empty="No handoffs have been recorded in this project." />;
  return <div className="timeline">{[...feed.data.items].reverse().map(item =>
    <TimelineEntry key={item.recordId} id={item.recordId}
      successor={feed.data?.items.find(candidate=>candidate.parent===item.recordId)?.recordId}
      active={item.recordId===selected}/>)}</div>;
}
function TimelineEntry({id,successor,active}:{id:string;successor?:string;active:boolean}) {
  const next=useData<Source>(successor ? '/memory/handoffs/'+encodeURIComponent(successor) : undefined);
  return <HandoffRow id={id} receiver={next.data?.record.provenance.agent.client} active={active}/>;
}

export function Overview({incidents,handoffs,retry,connection}:{incidents:Feed<IncidentList>;handoffs:Feed<HandoffList>;retry:()=>void;connection:string}) {
  const demo=useData<Source>(legacy ? recordPath(demoId) : undefined);
  return <>
    <PageTitle title="Overview" description="Project memory, verified evidence, and work in flight." action={<a className="secondary" href="#memory">Browse memory <span aria-hidden="true">↗</span></a>}/>
    {legacy && <section className="demo-hero" aria-labelledby="demo-title">
      <div className="hero-content"><span className="eyebrow"><i/> Controlled fixture</span>
        <h2 id="demo-title">{demo.data?.record.description ?? 'Trace a decision back to its evidence'}</h2>
        <p>Follow a failed attempt through the firewall and inspect the evidence behind the alternative.</p>
        <div className="line"><a className="primary" href={demoLink}>Open firewall demo <span aria-hidden="true">→</span></a>
          <a href="#fixes" className="text-action">Inspect evidence</a></div>
      </div>
      <div className="trace" aria-label="Workflow from memory through firewall to evidence">
        <div><span>01</span><strong>Engineering memory</strong><small>Recall a prior attempt</small></div>
        <div className="trace-key"><span>02</span><strong>Dead-End Firewall</strong><small>Compare against the record</small></div>
        <div><span>03</span><strong>Verified fix</strong><small>Inspect the execution evidence</small></div>
      </div>
    </section>}
    <div className="status-strip">
      <div><span>Project scope</span><code>{projectId}</code></div>
      <div><span>{providerName}</span><strong>{connection}</strong></div>
      <div><span>Recent incidents</span><strong>{incidents.data ? incidents.data.items.length + (incidents.data.truncated ? '+' : '') : '—'}</strong></div>
      <div><span>Recent handoffs</span><strong>{handoffs.data ? handoffs.data.items.length + (handoffs.data.truncated ? '+' : '') : '—'}</strong></div>
    </div>
    <div className="split overview-grid">
      <Panel title="Recent engineering memory" action={<a href="#memory">View memory →</a>}>
        <FeedRows feed={incidents} retry={retry}/>
        {demo.data?.record.failedApproaches.length ? <div className="panel-foot line"><Pill tone="red">Recorded failure</Pill>
          <span>{demo.data.record.failedApproaches[0].approach}</span></div>:null}
      </Panel>
      <Panel title="Handoff activity" action={<a href="#handoffs">View handoffs →</a>}><Timeline feed={handoffs} retry={retry}/></Panel>
    </div>
  </>;
}

export function Memory({ feed, selected, retry }: {feed:Feed<IncidentList>;selected?:string;retry:()=>void}) {
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('all');
  const [matches,setMatches]=useState<{ids?:string[];error?:string;busy?:boolean;truncated?:boolean}>({});
  const source=useData<Source>(selected ? recordPath(selected) : undefined);
  const runSearch=async(e:FormEvent)=>{
    e.preventDefault();
    if (!query.trim()) {setMatches({});return;}
    setMatches({busy:true});
    try {
      const {hits,coverage}=await request<{hits:{recordId:string}[];coverage:{limitReached:boolean;invalid:number;conflicts:unknown[]}}>(
        '/memory/search',{query:query.trim(),coverage:true});
      if (coverage.invalid || coverage.conflicts.length) throw Error('INVALID_SEARCH');
      setMatches({ids:hits.filter(x=>!x.recordId.startsWith('HO-')).map(x=>x.recordId),truncated:coverage.limitReached});
    } catch(err) {setMatches({error:errorMessage(err)});}
  };
  const ids=matches.ids ?? feed.data?.items.map(item=>item.recordId);
  return <>
    <PageTitle title="Engineering Memory" description="Search project incidents, failed approaches, and recorded fixes." />
    <form className="searchbar" onSubmit={runSearch}>
      <label className="search-field"><span aria-hidden="true">⌕</span><input type="search" maxLength={300} value={query} onChange={e=>{setQuery(e.target.value);if(!e.target.value)setMatches({});}} placeholder="Search project memory…" aria-label="Search project memory"/></label>
      <select aria-label="Record kind" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All records</option><option value="engineering">Engineering</option><option value="synthetic">Synthetic</option></select>
      <button className="secondary" disabled={matches.busy}>Search</button>
    </form>
    <div className="split memory-grid">
      <Panel title={matches.ids ? 'Search results' : 'Recent incidents'}>
        {matches.truncated && <p role="status">Result limit reached. Refine the search to inspect more evidence.</p>}
        {matches.busy ? <State empty="Searching project memory…"/> :
          matches.error ? <State error={matches.error}/> :
          ids ? <MemoryResults ids={ids} filter={filter}/> : <State error={feed.error} retry={retry}/>}
      </Panel>
      <Panel title="Incident details">
        {selected ? (source.data ? <IncidentDetail source={source.data}/> : <State error={source.error}/>) :
          <State empty="Select an incident to inspect its evidence and provenance."/>}
      </Panel>
    </div>
  </>;
}
function MemoryResults({ids,filter}:{ids:string[];filter:string}) {
  const [state,setState]=useState<{data?:Source[];error?:string}>({});
  const key=ids.join(',');
  useEffect(()=>{
    const controller=new AbortController();
    setState({});
    Promise.all(key.split(',').filter(Boolean).slice(0,20).map(id=>request<Source>(recordPath(id),undefined,controller.signal)))
      .then(data=>{if(!controller.signal.aborted)setState({data});},error=>{if(!controller.signal.aborted)setState({error:errorMessage(error)});});
    return ()=>controller.abort();
  },[key]);
  const visible=state.data?.filter(source=>filter==='all'||source.record.kind===filter);
  return visible ? (visible.length ? visible.map(s=><Summary key={s.recordId} source={s}/>) : <State empty="No records match these filters."/>)
    : <State error={state.error}/>;
}
function IncidentDetail({source}:{source:Source}) {
  const {record}=source;
  return <div className="panel-body stack">
    <div className="line"><Pill>{label(record.kind)}</Pill><Pill tone={['learned','stored'].includes(source.processing)?'green':''}>{source.processing}</Pill></div>
    <h3>{record.description}</h3>
    <SourceLine source={source}/>
    {source.imported && <p>Imported record. Execution claims are untrusted.</p>}
    <KeyValue title="Root cause">{record.verification?.rootCause ?? 'Unavailable'}</KeyValue>
    <KeyValue title="Freshness">Unknown until compared with a current execution context</KeyValue>
    {record.context?.files && <KeyValue title="Affected files"><code>{record.context.files.join(', ')}</code></KeyValue>}
    <KeyValue title="Base fingerprint"><code>{record.provenance.baseRevision}</code></KeyValue>
    {record.kind==='engineering' && !record.failedApproaches.length && <p>No failed changes were recorded.</p>}
    {record.failedApproaches.map(f=><div className="callout red" key={f.id}><strong>{f.approach}</strong><p>{f.observed}</p></div>)}
    {record.verification?.origin==='controlled-node-snapshots' && record.decisions.map(d=>
      <KeyValue key={d.choice} title={d.choice}>{d.reason}</KeyValue>)}
    {record.handoff?.next.map(step=><KeyValue key={step} title="Recommended next action">{step}</KeyValue>)}
    {legacy && record.provenance.taskId==='controlled-cache-invalidation' && record.failedApproaches.length>0 &&
      <a href={'#firewall/'+source.recordId}>Evaluate recorded approaches →</a>}
    {record.successfulFix && <div className="callout amber"><strong>{record.successfulFix}</strong><p>Recorded claim. Check the fix registry before reuse.</p></div>}
    {record.verification && <div><h4>{source.imported ? 'Imported run claims' : 'Controlled fixture execution'}</h4><Evidence runs={record.verification.runs}/></div>}
    <div className="command"><code>devrecall get {source.recordId}</code><Copy compact value={'devrecall get '+source.recordId} name="Copy CLI command"/></div>
  </div>;
}

export function Firewall({demo,recordId}:{demo:boolean;recordId?:string}) {
  const [problem,setProblem]=useState('');
  const [approach,setApproach]=useState('');
  const [contextText,setContextText]=useState('');
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState<Guidance>();
  const [error,setError]=useState('');
  const demoSource=useData<Source>(demo ? recordPath(recordId ?? demoId) : undefined);
  const cacheDemo=demoSource.data?.record.provenance.taskId==='controlled-cache-invalidation';
  const current=useData<Context>(demo && (!recordId || cacheDemo) ?
    '/memory/demo-context'+(cacheDemo?'?fixture=cache':'') : undefined);
  useEffect(()=>{
    if (demoSource.data && current.data) {
      setProblem(demoSource.data.record.description);
      setApproach(demoSource.data.record.failedApproaches[0]?.approach ?? '');
      setContextText(JSON.stringify(current.data,null,2));
    }
  },[demoSource.data,current.data]);
  async function submit(event:FormEvent) {
    event.preventDefault(); setError('');setResult(undefined);
    let context:unknown={};
    try { if(contextText.trim())context=JSON.parse(contextText); } catch {setError('Enter a valid JSON object for execution context.');return;}
    setBusy(true);
    try {setResult(await request('/memory/check',{projectId,problem,approach,context}));}
    catch(err){setError(errorMessage(err));}
    finally{setBusy(false);}
  }
  return <>
    <PageTitle title="Dead-End Firewall" description="Check a proposed approach against previous engineering failures." action={legacy&&!demo&&<a className="secondary" href={demoLink}>Load controlled fixture →</a>}/>
    {demo && <div className="context-banner"><Pill tone="amber">Controlled fixture</Pill><span>Inputs come from the existing engineering record and current fixture context.</span></div>}
    <div className="split firewall-grid">
      <Panel title="Evaluate an approach"><form className="panel-body stack" onSubmit={submit}>
        {demo&&(demoSource.error||current.error)&&<State error={demoSource.error||current.error}/>}
        <label>Engineering problem<textarea required maxLength={260} rows={3} value={problem} onChange={e=>setProblem(e.target.value)} placeholder="Describe the error or regression"/></label>
        {cacheDemo && <label>Recorded approach<select value={approach} onChange={e=>{setApproach(e.target.value);setResult(undefined);}}>
          <option value={demoSource.data?.record.failedApproaches.some(f=>f.approach===approach)?'':approach}>Choose an approach</option>
          {demoSource.data?.record.failedApproaches.map(f=><option key={f.id} value={f.approach}>{f.approach}</option>)}
        </select></label>}
        <label>Proposed approach<textarea required maxLength={260} rows={3} value={approach} onChange={e=>setApproach(e.target.value)} placeholder="Describe the change you intend to make"/></label>
        <details className="context-fields"><summary>Execution context <span className="muted">Optional</span></summary>
          <label className="context-input">Context JSON<textarea rows={8} value={contextText} onChange={e=>setContextText(e.target.value)} placeholder='{"files":["src/example.ts"],"revision":"…"}'/></label>
          <p>Include revision, files, component, framework, dependencies, and environment for a stronger match.</p></details>
        <button className="primary full" disabled={busy}>{busy?'Checking project memory…':'Evaluate approach'} <span aria-hidden="true">→</span></button>
        <p className="muted fine">Decisions are advisory. Enforcement depends on the integrating client.</p>
      </form></Panel>
      <Panel title="Evaluation result">
        {error ? <State error={error}/> : busy ? <State empty="Comparing approach with recorded failures…"/> :
          result ? <Decision data={result}/> : <div className="decision-empty"><div aria-hidden="true">◇</div><h3>Awaiting an approach</h3><p>Submit a proposal to see its decision, matching evidence, and available alternatives.</p></div>}
      </Panel>
    </div>
  </>;
}
function ConflictSources({data}:{data:Guidance}) {
  if (!data.conflictSources?.length) return null;
  return <div className="stack"><h4>Sources to review</h4>
    {data.conflictSources.map(({recordId,sourceId}) =>
      <div key={recordId+'/'+sourceId}><a href={'#memory/'+recordId}>{short(recordId)}</a> · <code>{short(sourceId)}</code></div>)}
  </div>;
}

export function Decision({data}:{data:Guidance}) {
  const tone=data.outcome==='BLOCK'?'red':data.outcome==='WARN'||data.outcome==='UNKNOWN'?'amber':'green';
  return <div className="panel-body stack" role="status">
    <div className={'decision '+tone}><span>Firewall decision</span><strong>{data.outcome}</strong><small>{data.reason ? errorMessage(new Error(data.reason)) : data.coverage}</small></div>
    <ConflictSources data={data}/>
    {data.findings?.map((f,i)=><FindingDetails key={f.sourceId+i} finding={f}/>)}
  </div>;
}
function FindingDetails({finding:f}:{finding:Finding}) {
  return <div className="stack finding"><div><h3>{f.approach}</h3><p>{f.explanation}</p></div>
    <KeyValue title="Failure reason">{f.reason}</KeyValue><KeyValue title="Freshness">{label(f.freshness.status)}</KeyValue>
    <div className="line"><a href={'#memory/'+f.provenance.recordId}>View incident →</a><Copy value={f.sourceId} name="Copy source ID" compact/></div>
    {f.evidence && <Evidence runs={[f.evidence]}/>}
    {f.alternative && <div className="callout green"><h4>Verified alternative</h4><strong>{f.alternative}</strong><p><a href="#fixes">Open fix registry →</a></p></div>}
    <ul className="limits">{f.limitations.map(x=><li key={x}>{x}</li>)}</ul>
  </div>;
}

export function Fixes() {
  const receipts=useData<import('../../packages/verification/repository.js').LocalReceipt[]>('/memory/local-receipts');
  const source=useData<Source>(legacy ? recordPath(demoId) : undefined);
  const context=useData<Context>(legacy ? '/memory/demo-context' : undefined);
  const [problem,setProblem]=useState('');
  const [state,setState]=useState<{data?:Guidance;error?:string}>({});
  const demoProblem=source.data?.record.description;
  useEffect(()=>{
    if(!demoProblem||!context.data)return;
    const controller=new AbortController();
    setProblem(demoProblem);
    request<Guidance>('/memory/fixes',{projectId,problem:demoProblem,context:context.data},controller.signal)
      .then(data=>{if(!controller.signal.aborted)setState({data});},
        error=>{if(!controller.signal.aborted)setState({error:errorMessage(error)});});
    return ()=>controller.abort();
  },[demoProblem,context.data]);
  async function search(event:FormEvent) {
    event.preventDefault();setState({});
    try {const data=await request<Guidance>('/memory/fixes',{projectId,problem,context:problem===demoProblem?context.data:{}});
      setState({data});}
    catch(err){setState({error:errorMessage(err)});}
  }
  return <>
    <PageTitle title="Verified Fixes" description="Inspect the execution evidence behind each recommendation."/>
    <form className="searchbar" onSubmit={search}><label className="search-field"><span aria-hidden="true">⌕</span>
      <input required minLength={2} maxLength={260} aria-label="Search fixes by problem" value={problem} onChange={e=>setProblem(e.target.value)} placeholder="Search fixes by problem…"/></label><button className="secondary">Search</button></form>
    <Panel title="Fix evidence">{state.data ? <FixResults data={state.data}/> :
      <State error={state.error||source.error||context.error} empty={!legacy ? "Search for a problem to inspect project evidence." : undefined}/>}</Panel>
    <Panel className="section-gap" title="Local repository receipts" action={<Pill>Local trust only</Pill>}>
      {!receipts.data ? <State error={receipts.error}/> : !receipts.data.length ?
        <State empty="No approved repository receipts on this computer."/> :
        receipts.data.map(r=><div className="panel-body stack" key={r.digest}>
          <div className="line"><strong>{r.source}</strong>
            <code>{r.red.passed}/{r.green.passed} → {r.green.passed}/{r.green.passed}</code>
            <small>{time(r.green.startedAt)} · Node {r.node}</small></div>
          <code>{r.command}</code>
          <div className="line"><code>{short(r.red.revision)} → {short(r.green.revision)}</code>
            <Copy compact name="Copy local receipt digest" value={r.digest}/></div>
        </div>)}
    </Panel>
  </>;
}

export function FixResults({data}:{data:Guidance}) {
  if (data.reason) return <State error={errorMessage(new Error(data.reason))}/>;
  return <>
    {data.coverage && <div className="panel-body" role="status">
      {data.outcome !== 'RETRIEVED' && <strong>{data.outcome} </strong>}{data.coverage}
      <ConflictSources data={data}/>
    </div>}
    {data.fixes?.length ? data.fixes.map(f=><FixDetails key={f.sourceId} fix={f}/>) :
      data.outcome === 'RETRIEVED' && <State empty="No relevant recorded fixes. Try a different problem description."/>}
  </>;
}

export function Handoffs({feed,selected,retry}:{feed:Feed<HandoffList>;selected?:string;retry:()=>void}) {
  const id=selected??feed.data?.items[0]?.recordId;
  const stored=useData<Source>(id?'/memory/handoffs/'+encodeURIComponent(id):undefined);
  const context=useData<Context>(legacy ? '/memory/demo-context' : undefined);
  const [state,setState]=useState<{id:string;data?:Resume;error?:string}>({id:''});
  useEffect(()=>{
    if(!id||!stored.data||(legacy&&!context.data))return;
    const controller=new AbortController();
    const comparison=legacy && stored.data.record.handoffDetails?.incident.recordId===demoId ? context.data : {};
    request<Resume>('/memory/handoffs/'+encodeURIComponent(id)+'/resume',{context:comparison},controller.signal)
      .then(data=>{if(!controller.signal.aborted)setState({id,data});},
        error=>{if(!controller.signal.aborted)setState({id,error:errorMessage(error)});});
    return ()=>controller.abort();
  },[id,context.data,stored.data]);
  const data=state.id===id?state.data:undefined;
  return <>
    <PageTitle title="Agent Handoffs" description="Follow the approved engineering context across agent sessions."/>
    <div className="split handoff-grid">
      <Panel title="Handoff timeline"><Timeline feed={feed} selected={id} retry={retry}/></Panel>
      <Panel title="Context briefing" action={data&&<div className="line"><Copy value={handoffMarkdown(data)} name="Copy Markdown"/><Copy value={JSON.stringify(data,null,2)} name="Copy JSON"/></div>}>
        {data ? <div className="panel-body stack">
          <div className="line"><Pill tone={data.actionable?'green':'amber'}>{label(data.freshness.status)}</Pill><code>{data.provenance.agent.client}</code></div>
          <h3>{data.objective}</h3><p>{data.problem}</p>
          <div className="meta-grid">
            <KeyValue title="Recorded at">{time(data.provenance.recordedAt)}</KeyValue>
            <KeyValue title="Handoff source"><code>{short(data.source.sourceId)}</code> <Copy compact value={data.source.sourceId} name="Copy source ID"/></KeyValue>
            <KeyValue title="Incident"><a href={'#memory/'+data.incident.recordId}>{short(data.incident.recordId)}</a></KeyValue>
            {data.parent&&<KeyValue title="Previous handoff"><a href={'#handoffs/'+data.parent.recordId}>{short(data.parent.recordId)}</a></KeyValue>}
          </div>
          <HandoffListSection title="Completed" entries={data.progress?.done}/>
          <HandoffListSection title="Failed approaches" entries={data.failedApproaches.map(f=>f.approach+' — '+f.observed)}/>
          <HandoffListSection title="Historically verified fixes" entries={data.fixes.filter(f=>f.status==='verified').map(f=>f.solution)}/>
          <HandoffListSection title="Remaining tasks" entries={data.progress?.next}/>
          <HandoffListSection title="Blockers and risks" entries={[...(data.progress?.broken??[]),...data.risks]}/>
          <div className="callout amber"><h4>{data.actionable?'Next action':'Recorded next action'}</h4><strong>{data.suggestedNext}</strong></div>
          <HandoffListSection title="Constraints and limitations" entries={[...data.constraints,...data.limitations]}/>
        </div>:<State error={stored.error||context.error||(state.id===id?state.error:undefined)} empty={!id&&feed.data?'No handoff selected.':undefined}/>}
      </Panel>
    </div>
  </>;
}
function HandoffListSection({title,entries}:{title:string;entries?:string[]}) {
  return <div><h4>{title}</h4>{entries?.length ? <ul className="limits">{entries.map((x,i)=><li key={i}>{x}</li>)}</ul>:<p>None recorded</p>}</div>;
}
