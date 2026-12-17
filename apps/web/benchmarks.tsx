import { useState } from 'react';
import type { reports } from '../../packages/benchmark/reports.js';
import { demoId, short, time, useData } from './data.js';
import { Copy, Panel, Pill, State } from './ui.js';
import { PageTitle } from './pages.js';

type Results = Awaited<ReturnType<typeof reports>>;
type Trial = Results['pairs'][number]['runs'][number];
const seconds = (n:number) => (n/1000).toFixed(3)+' s';
const rows:[string,(trial:Trial)=>string | number | undefined][]=[
  ['Task',r=>r.solved?'Solved':'Unsolved'],
  ['Final tests',r=>r.tests[2].passed==null?'Unavailable':r.tests[2].passed+'/4'],
  ['Changed submissions',r=>r.changed],
  ['Failed attempts',r=>r.failed],
  ['Repeated failures',r=>r.repeated],
  ['Test executions',r=>r.tests.length],
  ['Elapsed',r=>seconds(r.elapsedMs)],
  ['Retrieval',r=>r.memory?seconds(r.memory.elapsedMs):'Off'],
  ['Firewall',r=>r.memory?.firewall ?? 'Off'],
  ['Agent tool calls',r=>r.agent?.toolCalls],
  ['Reported tokens',r=>r.agent?.tokens ?? 'Unavailable'],
];

export function Benchmarks(){
  const {data,error}=useData<Results>('/memory/benchmarks');
  const [selected,setSelected]=useState(0);
  const pairs=data?.pairs.filter(p=>p.complete)??[];
  const pair=pairs[selected];
  const arms=['baseline','assisted'] as const;
  const summary=arms.map(arm=>{
    const runs=pairs.flatMap(p=>p.runs.filter(r=>r.arm===arm));
    return {arm,solved:runs.filter(r=>r.solved).length,
      mean:runs.length?runs.reduce((sum,r)=>sum+r.elapsedMs,0)/runs.length:0};
  });
  const max=Math.max(1,...summary.map(s=>s.mean));
  const submissions=(arm:typeof arms[number])=>pair.runs.find(r=>r.arm===arm)!.changed!;
  return <>
    <PageTitle title="Benchmarks" description="Controlled coding trials with and without project memory."/>
    {!data ? <State error={error}/> : <>
      {pair ? <>
        <Panel title={pair.scenario} action={<Pill tone="amber">{pairs.length} paired trials · {pairs.length*2} sessions</Pill>}>
          <div className="panel-body stack">
            <div><h4>Mean elapsed time</h4>
              {summary.map(s=><div className="bench-bar" key={s.arm}>
                <strong>{s.arm==='baseline'?'Baseline':'Assisted'}</strong>
                <div><span style={{width:(s.mean/max*100)+'%'}}/></div>
                <code>{seconds(s.mean)}</code><small>{s.solved}/{pairs.length} solved</small>
              </div>)}
            </div>
            <p>Includes the initial failing suite, generation, candidate test and independent recheck. Assisted runs include Geniffy retrieval and firewall evaluation.</p>
          </div>
        </Panel>
        <Panel className="section-gap" title="Trial details" action={<select aria-label="Select paired trial" value={selected} onChange={e=>setSelected(Number(e.target.value))}>
          {pairs.map((p,i)=><option key={p.id} value={i}>Pair {i+1} · {p.runs[0].arm} first</option>)}
        </select>}>
          <table className="bench-table"><thead><tr><th>Measure</th><th>Baseline</th><th>Assisted</th></tr></thead>
            <tbody>{rows.map(([label,value])=><tr key={label}><th scope="row">{label}</th>
              {arms.map(arm=><td key={arm}>{value(pair.runs.find(r=>r.arm===arm)!)}</td>)}</tr>)}</tbody>
          </table>
          <div className="panel-body stack">
            <div className="line"><small>{time(pair.runs[0].startedAt)} · OpenCode {pair.runs[0].version} · {pair.model}</small>
              <Copy compact value={'docs/verification/benchmarks/'+pair.id+'.json'} name="Copy evidence path"/></div>
            <div className="line"><Pill tone="amber">{pair.runs.every(r=>r.solved)
              ? 'Steps saved · '+(submissions('baseline')-submissions('assisted')) : 'Steps saved · unavailable'}</Pill>
              <small>Baseline minus assisted submissions</small></div>
            <p>Pair <code>{short(pair.id)}</code> · <a href={'#memory/'+demoId}>Geniffy source →</a></p>
          </div>
        </Panel>
      </>:<State empty="No complete benchmark pairs yet."/>}
      {data.pairs.filter(p=>!p.complete).map(p=><p key={p.id}>Excluded incomplete pair <code>{p.id}</code> · {p.runs.map(r=>r.error??r.arm).join(', ')}</p>)}
      {data.truncated&&<p>Showing a limited sample of 100 files.</p>}
      <Panel className="section-gap" title="Method and limits"><div className="panel-body stack">
        <p>Fresh sessions received identical code and tests. Only the assisted prompt included a live evidence extract. The harness checked the historical failure before generation. Each agent supplied one expression with tools disabled.</p>
        <p>A repeat requires the exact failed snapshot. Token totals come from OpenCode. One small task cannot establish a productivity gain or measure iterative debugging.</p>
      </div></Panel>
      <Panel className="section-gap" title="Cache invalidation investigation"><div className="panel-body stack">
        <p>OpenCode discovery session · {data.discovery.candidates.length} submitted changes · {data.discovery.candidates.filter(c=>c.result.exit!==0).length} failed approaches</p>
        {[data.discovery.base,...data.discovery.candidates.map(c=>c.result)].map((run,i)=>
          <div className="line" key={i}><strong>{i?'Submission '+i:'Original'}</strong>
          <code>{run.tests.filter(t=>t.pass).length}/{run.tests.length} tests passed · exit {run.exit}</code></div>)}
        <small>Memory-assisted comparison pending.</small>
      </div></Panel>
      <Panel className="section-gap" title="Deterministic controls" action={<Pill>Separate sample</Pill>}>
        <div className="panel-body stack">
          <p>Node test passes on the original, attempted and fixed snapshots. These scripted executions are excluded from agent results.</p>
          {data.controls.map(c=><div className="line" key={c.name}><strong>{c.name==='boundary'?'Page boundaries':'Retry limits'}</strong>
            <code>{c.counts.join(' → ')}</code><Copy compact value={c.digest} name="Copy receipt digest"/></div>)}
          <code>docs/verification/controls.json</code>
        </div>
      </Panel>
    </>}
  </>;
}
