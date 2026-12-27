import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { legacy, providerName, loadProject, projectId, useData, type HandoffList, type IncidentList } from './data.js';
import { Benchmarks } from './benchmarks.js';
import { Firewall, Fixes, Handoffs, Memory, Overview, PageTitle } from './pages.js';
import { KeyValue, Panel, Pill, State } from './ui.js';
import './style.css';

const pages = [
  ['overview','Overview','⊞'], ['memory','Engineering Memory','◎'], ['firewall','Dead-End Firewall','◇'],
  ['fixes','Verified Fixes','◈'], ['handoffs','Agent Handoffs','⇄'], ['benchmarks','Benchmarks','▥'], ['settings','Settings','⚙'],
] as const;

function readRoute() {
  const [name,id] = location.hash.slice(1).split('/');
  const page = pages.find(x=>x[0]===name && (legacy || name!=='benchmarks')) ?? (name==='memories'?pages[1]:pages[0]);
  return { page, id: id && /^[A-Za-z0-9_-]{1,100}$/.test(id) ? id : undefined };
}

function Dashboard() {
  const [route,setRoute]=useState(readRoute);
  const [menu,setMenu]=useState(false);
  const [refresh,setRefresh]=useState(0);
  const health=useData<{geniffy:{credentialsConfigured:boolean;projectSpaceConfigured:boolean}}>('/health',refresh);
  const connection=useData<{connectivity:string;space:string;restricted:boolean}>('/memory/connection',refresh);
  const incidents=useData<IncidentList>('/memory/incidents',refresh);
  const handoffs=useData<HandoffList>('/memory/handoffs',refresh);
  const local=providerName==='Local';
  const online=connection.data?.connectivity==='verified';
  const provider=online?'Connected':connection.error?'Unavailable':'Connecting…';
  const retry=()=>setRefresh(value=>value+1);

  useEffect(()=>{
    const change=()=>{
      setRoute(readRoute());setMenu(false);
      window.scrollTo(0,0);
      requestAnimationFrame(()=>document.querySelector<HTMLElement>('main')?.focus({preventScroll:true}));
    };
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')setMenu(false);};
    window.addEventListener('hashchange',change);
    document.addEventListener('keydown',escape);
    return ()=>{window.removeEventListener('hashchange',change);document.removeEventListener('keydown',escape);};
  },[]);
  const [page,title]=route.page;
  useEffect(()=>{document.title=title+' · DevRecall';},[title]);

  return <div className="app-shell">
    <a href="#main" className="skip" onClick={e=>{e.preventDefault();document.querySelector<HTMLElement>('main')?.focus();}}>Skip to content</a>
    <header className="mobile-header"><a className="brand" href="#overview"><Brand/>DevRecall</a>
      <button className="secondary" aria-expanded={menu} aria-controls="main-nav" onClick={()=>setMenu(!menu)}>{menu?'Close':'Menu'}</button>
    </header>
    <aside className={'sidebar '+(menu?'open':'')}>
      <a className="brand desktop-brand" href="#overview"><Brand/>DevRecall</a>
      <div className="project"><span className="project-icon" aria-hidden="true">D</span><div><strong>DevRecall</strong><code>{projectId}</code></div></div>
      <nav id="main-nav" aria-label="Main navigation">
        <span className="nav-label">Workspace</span>
        {pages.filter(([id])=>legacy || id!=='benchmarks').map(([id,name,glyph])=><a key={id} href={'#'+id} aria-current={id===page?'page':undefined} onClick={()=>setMenu(false)}>
          <span aria-hidden="true" className="nav-icon">{glyph}</span>{name}
        </a>)}
      </nav>
      <div className="sidebar-footer"><div className="line"><i className={'dot '+(online?'on':connection.error?'off':'')}/><strong>{providerName}</strong><span>{provider}</span></div><small>Project memory</small></div>
    </aside>
    <div className="workspace">
      <div className="topbar"><div className="breadcrumb"><a href="#overview">Workspace</a><span aria-hidden="true">/</span><strong>{title}</strong></div>
        <button className="connection-button" onClick={retry} title="Refresh project connection"><i className={'dot '+(online?'on':connection.error?'off':'')}/> {providerName} <span>{provider}</span></button>
      </div>
      <main className="content" id="main" tabIndex={-1} key={page==='firewall'? page+route.id : page}>
        {page==='overview'&&<Overview incidents={incidents} handoffs={handoffs} retry={retry} connection={provider}/>}
        {page==='memory'&&<Memory feed={incidents} selected={route.id} retry={retry}/>}
        {page==='firewall'&&<Firewall key={route.id} demo={legacy && Boolean(route.id)} recordId={route.id==='demo'?undefined:route.id}/>}
        {page==='fixes'&&<Fixes/>}
        {page==='handoffs'&&<Handoffs feed={handoffs} selected={route.id} retry={retry}/>}
        {page==='benchmarks'&&<Benchmarks/>}
        {page==='settings'&&<><PageTitle title="Settings" description="Inspect local runtime, project scope, and integrations."/>
          <Panel title="Project connection" action={<button className="secondary" onClick={retry}>Refresh status</button>}>
            {health.error && <State error={health.error} retry={retry}/>}
            <div className="panel-body stack">
              <KeyValue title="Project space"><code>{local ? projectId : connection.data?.space ?? 'Unverified'}</code></KeyValue>
              <KeyValue title={providerName+" provider"}><Pill tone={online?'green':'amber'}>{provider}</Pill></KeyValue>
              <KeyValue title="Application credential">{local?'Not required':health.data?(health.data.geniffy.credentialsConfigured?'Configured':'Missing'):'Unknown'}</KeyValue>
              <KeyValue title="Scope verification">{local?'Worktree binding':online && connection.data?.restricted?'Restricted credential verified':'Unverified'}</KeyValue>
            </div></Panel>
          <Panel className="section-gap" title="Integrations and limits"><div className="panel-body stack">
            <KeyValue title="DevRecall CLI">Project recall, advisory firewall, verification and human-approved handoffs</KeyValue>
            {!local && <KeyValue title="Geniffy MCP">Codex and OpenCode · requires separate scope verification</KeyValue>}
            <KeyValue title="Dashboard access">Read-only · local trusted workspace</KeyValue>
            <KeyValue title="Deployment">Public access requires production authentication and authorization</KeyValue>
          </div></Panel></>}
      </main>
    </div>
  </div>;
}
function Brand(){return <span className="brand-mark" aria-hidden="true"><i/><i/><i/></span>;}

const root = createRoot(document.getElementById('root')!);
loadProject().then(() => root.render(<Dashboard/>)).catch(() =>
  root.render(<p>Project unavailable. Check the dashboard and API worktree bindings, then reload.</p>));
