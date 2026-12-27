import { useRef, useEffect, useState, type ReactNode } from 'react';
import { label, short, time, type Fix, type Run, type Source } from './data.js';

export function Copy({ value, name = 'Copy', compact = false }: {value: string; name?: string; compact?: boolean}) {
  const [status, setStatus] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return <button type="button" className={compact ? 'copy mini' : 'copy'} onClick={async () => {
    try { await navigator.clipboard.writeText(value); setStatus('Copied'); }
    catch { setStatus('Copy unavailable'); }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(''), 1800);
  }}><span aria-hidden="true">▢</span> <span aria-live="polite">{status || name}</span></button>;
}

export function Panel({ title, action, children, className = '' }: {title: string; action?: ReactNode; children: ReactNode; className?: string}) {
  return <section className={'panel ' + className}><div className="panel-heading"><h2>{title}</h2>{action}</div>{children}</section>;
}

export function State({ error, empty, retry }: {error?: string; empty?: string; retry?: () => void}) {
  return <div className={'state ' + (error ? 'error' : '')} role={error ? 'alert' : 'status'}>
    <span>{error ?? empty ?? 'Loading project records…'}</span>
    {error && retry && <button className="secondary" onClick={retry}>Try again</button>}
  </div>;
}
export function Pill({ children, tone = '' }: {children: ReactNode; tone?: string}) {
  return <span className={'pill ' + tone}>{children}</span>;
}
export function KeyValue({title, children}:{title:string;children:ReactNode}) {
  return <div className="key-value"><span>{title}</span><div>{children}</div></div>;
}
export function SourceLine({source}: {source: Source}) {
  return <div className="meta-grid">
    <KeyValue title="Record"><code title={source.recordId}>{short(source.recordId)}</code> <Copy compact value={source.recordId} name="Copy record ID"/></KeyValue>
    <KeyValue title="Provider source"><code title={source.sourceId}>{short(source.sourceId)}</code> <Copy compact value={source.sourceId} name="Copy source ID"/></KeyValue>
    <KeyValue title="Recorded by"><span>{source.record.provenance.agent.client}</span> <code>{short(source.record.provenance.agent.sessionId)}</code></KeyValue>
    <KeyValue title="Recorded at">{time(source.record.provenance.recordedAt)}</KeyValue>
  </div>;
}
const candidate = {base:'Original implementation', attempt:'Failed approach', solution:'Recorded solution'};
export function Evidence({ runs }: {runs: readonly Run[]}) {
  if (!runs.length) return <State empty="No recorded execution evidence." />;
  return <div className="evidence">
    <div className="command"><code>{runs[0].command}</code><Copy compact value={runs[0].command} name="Copy command"/></div>
    {runs.map(({candidate: kind, run, summary, timestamp, evidenceDigest, approach, failedCases}) => <div key={run.runId} className="run">
      <div><strong>{kind==='attempt' && failedCases ? approach : candidate[kind]}</strong><small>{summary} · {time(timestamp)}</small></div>
      <div className="run-result"><div className="case-track" aria-hidden="true">
        {Array.from({length: Math.min(24, run.passed + run.failed)},(_,i) =>
          <span key={i} className={i < run.passed ? 'passed' : 'failed'}/>)}
      </div><code>{run.passed}/{run.passed + run.failed} passed</code></div>
      <code className={run.exitCode ? 'danger-text' : 'success-text'}>exit {run.exitCode}</code>
      <Copy value={evidenceDigest} name="Copy evidence digest" compact />
    </div>)}
  </div>;
}

export function FixDetails({fix}:{fix:Fix}) {
  return <div className="panel-body stack">
    <div className="line"><Pill tone={fix.recommended ? 'green' : 'amber'}>{label(fix.status)}</Pill>
      <span className="muted">Freshness · {label(fix.freshness.status)}</span></div>
    <div><h3>{fix.problem}</h3><p>{fix.rootCause ?? 'Root cause is unavailable.'}</p></div>
    <div className={fix.recommended ? 'callout green' : 'callout amber'}>
      <strong>{fix.solution}</strong><p>{fix.recommended ? 'Recommended' : 'Historical only'} · {fix.limitation}</p>
    </div>
    <div className="meta-grid">
      <KeyValue title="Affected files">{fix.files?.join(', ') || 'Unknown'}</KeyValue>
      <KeyValue title="Base revision"><code title={fix.provenance.baseRevision}>{short(fix.provenance.baseRevision)}</code> <Copy compact value={fix.provenance.baseRevision} name="Copy revision"/></KeyValue>
      <KeyValue title="Evidence provenance">{fix.provenance.agent.client} · {time(fix.provenance.recordedAt)}</KeyValue>
      <KeyValue title="Provider source"><code>{short(fix.sourceId)}</code> <Copy compact value={fix.sourceId} name="Copy source ID"/></KeyValue>
    </div>
    {fix.evidence && <div><h4>Controlled fixture execution</h4><Evidence runs={fix.evidence.runs}/></div>}
  </div>;
}
