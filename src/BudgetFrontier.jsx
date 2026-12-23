import React, { useMemo, useState } from 'react';
import { buildBudgetFrontier } from './lib/decision.js';
import { safeUrl } from './lib/matching.js';

function Changes({ row }) {
  const [open, setOpen] = useState(false);
  return <details onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>Inspect changes</summary>
    {open && <>{[['Gained', row.gainedJobs], ['Lost', row.lostJobs]].map(([label, jobs]) =>
      <div key={label}><b>{label} · {jobs.length}</b>
        {jobs.slice(0, 8).map(job => <p className="fine" key={job.id}><a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company}</a></p>)}
        {jobs.length > 8 && <p className="fine">Showing 8 of {jobs.length} listings.</p>}
      </div>)}</>}
  </details>;
}

export default function BudgetFrontier({ jobs, profile, settings, now }) {
  const [open, setOpen] = useState(false);
  const { field, query, basis, costs, budget, goal } = settings;
  const rows = useMemo(() => open ? buildBudgetFrontier(jobs, profile, { field, query, basis, costs, goal, now },
    [0, 10, 20, 40, 80, Number(budget) || 0, Math.min(1000, (Number(budget) || 0) * 2)]) : [],
  [open, jobs, profile, field, query, basis, costs, goal, now, budget]);
  return <section className="panel content-panel frontier-panel">
    <h2>Learning budget trade-offs</h2>
    <p className="muted">Compare standard plans at fixed budgets, your current budget and twice that amount. Each uses the same candidate pool.</p>
    <button className="button secondary" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? 'Hide budget analysis' : 'Analyze budget trade-offs'}</button>
    {open && <>
      <p className="fine">Changes compare each plan with the preceding budget. Plans can replace skills, so individual listings may be lost even when total coverage rises.</p>
      <div className="frontier-rows">{rows.map((row, i) => <article className="frontier-row" key={row.budget}>
        <h3>{row.budget}h budget</h3>
        <p><b>+{row.decision.newly.length}</b> additional covered · {row.decision.hours}h used</p>
        <p className="fine">Skills · {row.decision.selected.join(', ') || 'None'}</p>
        {i > 0 && <p className="fine">For {row.extraBudget}h extra budget · {row.gained} gained, {row.lost} lost · net {row.gained - row.lost >= 0 ? '+' : ''}{row.gained - row.lost} · {((row.gained - row.lost) * 10 / row.extraBudget).toFixed(1)} net per 10h</p>}
        <p className="fine">{row.decision.optimality.coverageProven ? 'Maximum coverage proven for detected cues.' :
          `Coverage bound: ${row.decision.newly.length}–${row.decision.optimality.upperBound} additional listings.`}</p>
        {i > 0 && <Changes row={row}/>}
      </article>)}</div>
      <p className="fine">Hours are estimates. Discrete skill combinations can create uneven returns. Coverage bounds describe the indexed sample.</p>
    </>}
  </section>;
}
