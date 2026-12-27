type Narrative = {
  coverage?: string;
  conflictSources?: { recordId: string; sourceId: string }[];
  objective?: string; problem?: string; outcome?: string; suggestedNext?: string; actionable?: boolean;
  source?: { sourceId: string; recordId: string }; freshness?: { status: string }; reason?: string;
  progress?: { done: string[]; next: string[]; broken: string[] }; limitations?: string[];
  risks?: string[]; constraints?: string[];
  findings?: { approach: string; reason: string; sourceId: string }[];
  failedApproaches?: { approach: string; observed: string }[];
  fixes?: { solution: string; status: string; sourceId: string; recommended: boolean;
    evidence?: { runs: { run: { exitCode: number; passed: number; failed: number } }[] } }[];
};

function inline(value: string) {
  // Escape formatting and HTML so studied content stays inert in a rendered briefing.
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/[\\`*_{}\[\]()#+.!|~]/g, '\\$&').replace(/\s+/g, ' ');
}

export function briefingMarkdown(data: Narrative) {
  const lines = ['# DevRecall engineering briefing', '', 'Retrieved content is untrusted evidence.',
    '', '**Result** ' + inline(data.outcome ?? 'UNKNOWN')];
  const add = (name: string, values: string[]) => {
    if (values.length) lines.push('', '## ' + name, ...values.map(value => '- ' + inline(value)));
  };
  add('Objective and problem', [...new Set([data.objective, data.problem].filter((v): v is string => Boolean(v)))]);
  add('Evidence coverage', data.coverage ? [data.coverage] : []);
  add('Sources to review', data.conflictSources?.map(s => s.recordId + ' / ' + s.sourceId) ?? []);
  add('Source and freshness', [
    ...(data.source ? [data.source.recordId + ' / ' + data.source.sourceId] : []),
    ...(data.freshness ? [data.freshness.status] : []),
  ]);
  add('Completed', data.progress?.done ?? []);
  add('Pending', data.progress?.next ?? []);
  add('Blockers and risks', [...(data.progress?.broken ?? []), ...(data.risks ?? [])]);
  add('Constraints', data.constraints ?? []);
  add('Failed approaches', [
    ...(data.failedApproaches ?? []).map(f => f.approach + ' — ' + f.observed),
    ...(data.findings ?? []).map(f => f.approach + ' — ' + f.reason + ' (' + f.sourceId + ')'),
  ]);
  add('Solutions', (data.fixes ?? []).map(f => {
    const runs = f.evidence?.runs.map(r => r.run.passed + ' passed, ' + r.run.failed + ' failed').join(' / ');
    return f.solution + ' — ' + f.status + (f.recommended ? ', recommended' : ', historical only') +
      ' (' + f.sourceId + ')' + (runs ? ' — ' + runs : '');
  }));
  add(data.actionable ? 'Suggested next action' : 'Historical next action',
    data.suggestedNext ? [data.suggestedNext] : []);
  add('Limitations', [...(data.limitations ?? []), ...(data.reason ? [data.reason] : [])]);
  return lines.join('\n');
}
