import React, { useMemo, useState } from 'react';
import { buildSkillHourStability } from './lib/decision.js';
import { safeUrl } from './lib/matching.js';

function Examples({ title, count, jobs }) {
  return <div><p className="fine"><b>{title} · {count}</b></p>
    {jobs.map(job => <p className="fine" key={job.id}><a href={safeUrl(job.url)} target="_blank" rel="noreferrer">
      {job.title} · {job.company} ↗</a> · {job.source}</p>)}</div>;
}

export default function SkillPlanStability({ jobs, profile, settings, now, candidates, selected, onApply }) {
  const [open, setOpen] = useState(false);
  const [chosenSkill, setChosenSkill] = useState('');
  const [chosenRange, setChosenRange] = useState('');
  const skill = candidates.some(c => c.skill === chosenSkill) ? chosenSkill :
    selected[0] || candidates[0]?.skill || '';
  const { field, query, basis, costs, budget, goal } = settings;
  const analysis = useMemo(() => open && skill ? buildSkillHourStability(jobs, profile,
    { field, query, basis, costs, budget, goal, now }, skill) : null,
  [open, skill, jobs, profile, field, query, basis, costs, budget, goal, now]);
  const nearest = analysis?.nearestChange;
  const defaultIndex = analysis?.ranges.findIndex(r => nearest !== null && nearest >= r.min && nearest <= r.max) ?? -1;
  const index = chosenRange !== '' && analysis?.ranges[Number(chosenRange)] ? Number(chosenRange) : Math.max(0, defaultIndex);
  const range = analysis?.ranges[index];
  const estimate = range ? Math.max(range.min, Math.min(range.max, Math.round(analysis.currentHours))) : null;
  return <details className="plan-explanation" onToggle={e => { setOpen(e.currentTarget.open); }}>
    <summary>Check skill-plan stability</summary>
    {open && analysis && <>
      <p className="fine">Vary one skill’s estimated learning time while keeping the budget, other estimates and planning goal fixed. The planner checks whole-hour estimates from 1 to 1,000.</p>
      <label className="field-label">Skill to vary<select value={skill} onChange={e => {
        setChosenSkill(e.target.value); setChosenRange('');
      }}>{candidates.map(c => <option key={c.skill}>{c.skill}</option>)}</select></label>
      <p>Current estimate · <b>{analysis.currentHours}h</b> · {analysis.baseline.covered} additional listings</p>
      {nearest === null ? <p>No different recommendation on the whole-hour grid.</p> :
        <p>Nearest whole-hour estimate with a different recommendation · <b>{nearest}h</b></p>}
      <label className="field-label">Estimate range<select value={index} onChange={e => setChosenRange(e.target.value)}>
        {analysis.ranges.map((r, i) => <option key={i} value={i}>{r.min === r.max ? r.min + 'h' : r.min + '–' + r.max + 'h'} · {r.changed ? 'Different plan' : 'Current plan'}</option>)}
      </select></label>
      {range && <div>
        <p>Recommended skills · <b>{range.skills.join(', ') || 'None'}</b></p>
        <p className="fine">{range.covered} additional listings · {range.gained} gained · {range.lost} lost versus the current plan.</p>
        {range.remaining !== null && <p className="fine">{range.remaining} remain after removing the largest provider.</p>}
        {!!range.gained && <Examples title="Gained" count={range.gained} jobs={range.gainedExamples}/>}
        {!!range.lost && <Examples title="Lost" count={range.lost} jobs={range.lostExamples}/>}
        <button className="button secondary" onClick={() => { onApply(skill, estimate); setChosenRange(''); }}>
          Use {estimate}h for {skill}
        </button>
      </div>}
      <p className="fine">Estimates are editable assumptions. Fractional-hour changes between grid points are not checked. Up to five example links per change are shown.</p>
    </>}
  </details>;
}
