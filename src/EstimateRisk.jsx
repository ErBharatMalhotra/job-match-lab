import React, { useMemo, useState } from 'react';
import { analyzeEstimateBounds } from './lib/decision.js';
import { safeUrl } from './lib/matching.js';

function ListingChanges({ label, jobs }) {
  return <div><h4>{label} · {jobs.length}</h4>
    {jobs.slice(0, 5).map(job => <p className="fine" key={job.id}>
      <a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company} ↗</a>
    </p>)}
    {jobs.length > 5 && <p className="fine">Showing 5 of {jobs.length} listings.</p>}
  </div>;
}

export default function EstimateRisk({ jobs, profile, settings, now, selectedSkills, onUse, onBounds }) {
  const [open, setOpen] = useState(false);
  const applied = settings.upperCosts || {};
  const [draft, setDraft] = useState(() => ({ ...applied }));
  const dirty = JSON.stringify(draft) !== JSON.stringify(applied);
  const analysis = useMemo(() => open ? analyzeEstimateBounds(jobs, profile,
    { ...settings, now, selectedSkills }, applied) : null,
  [open, jobs, profile, settings, now, selectedSkills, applied]);
  const visible = analysis ? [...new Set([...analysis.nominal.candidates.map(c => c.skill),
    ...analysis.nominal.selected])] : [];
  return <details className="plan-explanation" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>Stress-test learning estimates</summary>
    {analysis && <>
      <p className="fine">Test all upper estimates together. Unedited estimates start 25% above nominal, capped at 1,000 hours. Edited bounds are saved in this workspace and cannot fall below nominal.</p>
      <div className="cost-grid">{visible.map(skill => <label key={skill}>{skill} · {analysis.bounds[skill].lower}h nominal
        <span><input type="number" min={analysis.bounds[skill].lower} max="1000" step="any"
          aria-label={skill + ' upper learning hours'}
          value={draft[skill] ?? analysis.bounds[skill].upper}
          onChange={e => setDraft(old => ({ ...old, [skill]: e.target.value }))}/></span>
      </label>)}</div>
      <button className="button secondary" disabled={!dirty} onClick={() => {
        const normalized = Object.fromEntries(Object.entries(draft).filter(([skill]) => analysis.bounds[skill])
          .map(([skill, value]) => {
            const { lower, upper } = analysis.bounds[skill];
            const number = value === '' ? upper : Number(value);
            return [skill, Number.isFinite(number) ? Math.max(lower, Math.min(1000, number)) : upper];
          }));
        setDraft(normalized); onBounds(normalized);
      }}>Recalculate bounds</button>
      <button className="button secondary" disabled={!Object.keys(draft).length && !Object.keys(applied).length}
        onClick={() => { setDraft({}); onBounds({}); }}>Reset upper estimates</button>
      {dirty && <p role="status" className="fine">Recalculate to apply your edited bounds.</p>}
      <div role="status">
        <p>Current plan at upper estimates · <b>{analysis.activeUpperHours}h</b> / {analysis.nominal.budget}h ·
          {' '}{analysis.activeWithinBudget ? 'within budget' : 'over budget'}</p>
        <p>Plan using upper estimates · <b>{analysis.cautious.newly.length}</b> additional listings ·
          {' '}{analysis.cautious.hours}h · {analysis.cautious.selected.join(', ') || 'No skills selected'}</p>
      </div>
      <button className="button primary" disabled={dirty || JSON.stringify([...analysis.cautious.selected].sort()) === JSON.stringify([...(selectedSkills || analysis.nominal.selected)].sort())}
        onClick={() => onUse(analysis.cautious.selected)}>Use upper-estimate plan</button>
      <details><summary>Inspect listing changes</summary>
        <ListingChanges label="Gained" jobs={analysis.gained}/>
        <ListingChanges label="Lost" jobs={analysis.lost}/>
      </details>
      <p className="fine">Unedited skills use the default upper estimate. The alternative searches the standard top 16 candidates. Hours are assumptions and coverage uses detected cues.</p>
    </>}
  </details>;
}
