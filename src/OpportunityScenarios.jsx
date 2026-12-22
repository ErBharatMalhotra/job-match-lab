import React, { useMemo, useState } from 'react';
import { compareScenarios, COUNTRIES, normalizeScenarios, scenarioDefaults } from './lib/scenarios.js';
import { JOB_FIELDS } from './lib/fields.js';
import { SKILLS, safeUrl, simulationSkills } from './lib/matching.js';

function ScenarioListings({ decision, profile }) {
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(10);
  const listings = [...decision.apply.map(job => ({ job, state: 'Current' })),
    ...decision.newly.map(job => ({ job, state: 'With plan' }))];
  return <details onToggle={e => setOpen(e.currentTarget.open)}><summary>Inspect source listings</summary>
    {open && <>{listings.slice(0, limit).map(({ job, state }) =>
      <div className="scenario-listing" key={job.id}><p className="fine"><a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company}</a> · {state}</p>
        <p className="fine">Detected cues · {simulationSkills(job, decision.basis).join(', ')}</p>
        {state === 'With plan' && <p className="fine">Missing from profile · {simulationSkills(job, decision.basis).filter(s => !profile.skills.includes(s)).join(', ')}</p>}
      </div>)}
      {!listings.length && <p className="fine">No covered listings in this scenario.</p>}
      {listings.length > limit && <button className="text-button" onClick={() => setLimit(n => n + 10)}>Show more listings</button>}</>}
  </details>;
}

export function OpportunityScenarios({ jobs, profile, now, settings, store, setStore }) {
  const defaults = scenarioDefaults(settings, profile.country);
  const drafts = normalizeScenarios(store?.drafts, defaults);
  const runs = Array.isArray(store?.runs) ? normalizeScenarios(store.runs, defaults) : null;
  const dirty = JSON.stringify(drafts) !== JSON.stringify(runs);
  const results = useMemo(() => runs ? compareScenarios(jobs, profile, runs, {
    now, basis: settings.basis, costs: settings.costs, goal: settings.goal
  }) : [], [jobs, profile, now, runs && JSON.stringify(runs), settings.basis, settings.costs, settings.goal]);
  const change = (index, key, value) => setStore(old => ({
    ...old, drafts: drafts.map((row, i) => i === index ? { ...row, [key]: value } : row)
  }));
  return <section className="panel content-panel scenario-panel" aria-labelledby="scenario-title">
    <div className="eyebrow">OPPORTUNITY SIMULATOR</div><h2 id="scenario-title" tabIndex={-1}>Compare career scenarios</h2>
    <p className="muted">Compare three countries, roles and learning budgets against the same current profile. Results use the coverage basis and skill-hour estimates above.</p>
    <div className="scenario-inputs">{drafts.map((row, index) => <fieldset className="scenario-input" key={index}>
      <legend>Scenario {index + 1}</legend>
      <label className="field-label">Scenario {index + 1} country<select value={row.country} onChange={e => change(index, 'country', e.target.value)}>
        {COUNTRIES.map(c => <option key={c}>{c}</option>)}</select></label>
      <label className="field-label">Scenario {index + 1} field<select value={row.field} onChange={e => change(index, 'field', e.target.value)}>
        <option value="all">All fields</option>{JOB_FIELDS.map(f => <option key={f}>{f}</option>)}</select></label>
      <label className="field-label">Scenario {index + 1} role title<input value={row.query} maxLength={120} onChange={e => change(index, 'query', e.target.value)} placeholder="Optional"/></label>
      <label className="field-label">Scenario {index + 1} hours<input type="number" min="0" max="1000" value={row.hours}
        onChange={e => change(index, 'hours', e.target.value === '' ? '' : Math.max(0, Math.min(1000, Number(e.target.value))))}/></label>
    </fieldset>)}</div>
    <div className="kit-actions"><button className="button primary" onClick={() => {
      const normalized = drafts.map(row => ({ ...row, hours: Number(row.hours) || 0 }));
      setStore({ drafts: normalized, runs: normalized });
    }}>Compare scenarios</button><button className="button secondary" onClick={() => setStore({ drafts: defaults, runs: null })}>Reset scenarios</button></div>
    {runs && dirty && <p className="notice" role="status">Inputs changed. Compare again to update the results below.</p>}
    {!!results.length && <div className="scenario-results">
      {results.map(({ scenario, decision: d, outsideBaseline }, index) => <article className="scenario-result" key={index}>
        <h3>Scenario {index + 1} results</h3>
        <p className="fine">{scenario.country} · {scenario.field === 'all' ? 'All fields' : scenario.field} · {scenario.query || 'All roles'} · {scenario.hours}h</p>
        <p><b>{d.apply.length}</b> currently covered · <b>+{d.newly.length}</b> with the plan</p>
        <p className="fine">Plan uses {d.hours} estimated hours. {index > 0 && `${outsideBaseline} covered listings are outside scenario 1’s covered set.`}</p>
        <p className="fine">Skills to learn · {d.selected.join(', ') || 'None'}</p>
        {!!d.contributions.length && <p className="fine">Postings dependent on each skill · {d.contributions.map(c => `${c.skill}: ${c.postingsLost}`).join(' · ')}. Counts can overlap.</p>}
        <p className="fine">{d.counts.comparable} comparable of {d.counts.recent} recent · {d.counts.unknown} unclear location · {d.counts.restricted} restricted · {d.counts.noCues} without cues</p>
        <ScenarioListings key={JSON.stringify(scenario)} decision={d} profile={profile}/>
      </article>)}
    </div>}
    <p className="fine">Each plan considers combinations of up to 16 frequent missing skills. Coverage bounds appear on the main learning plan. Counts can change with the index and your profile. Different scopes may have different sample sizes. Coverage uses detected cues and location text, not hiring probability or work authorization.</p>
  </section>;
}

export function SkillEvidence({ profile, setProfile, onEdit }) {
  const [skill, setSkill] = useState('SQL');
  const [note, setNote] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  const proofs = profile.skillProofs || {};
  return <section className="panel content-panel skill-proof-panel">
    <div className="eyebrow">PROFILE EVIDENCE</div><h2 id="skill-evidence-title" tabIndex={-1}>Record skill evidence</h2>
    <p className="muted">Record a real example of using a skill and confirm it before adding the skill to your profile. Evidence stays in this browser and is self-reported.</p>
    {profile.isSample && <p className="notice">Replace the sample profile first. <button className="text-button" onClick={onEdit}>Edit profile</button></p>}
    <label className="field-label">Evidence skill<select value={skill} onChange={e => {
      setSkill(e.target.value); setNote(proofs[e.target.value]?.note || ''); setConfirmed(false); setMessage('');
    }}>{SKILLS.map(s => <option key={s}>{s}</option>)}</select></label>
    <label className="field-label">Example of using this skill<textarea rows="3" maxLength={500} value={note} onChange={e => { setNote(e.target.value); setConfirmed(false); }}
      placeholder="Describe a project or task. Avoid confidential details."/></label>
    <label className="kit-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/> I have used this skill and this example is accurate.</label>
    <button className="button primary" disabled={profile.isSample || !confirmed || !note.trim()} onClick={() => {
      setProfile(old => ({ ...old, skills: [...new Set([...old.skills, skill])],
        skillProofs: { ...(old.skillProofs || {}), [skill]: { note: note.trim(), recordedAt: new Date().toISOString() } } }));
      setConfirmed(false); setMessage('Evidence saved and skill confirmed.');
    }}>Save evidence and confirm skill</button>
    <p role="status" className="fine">{message}</p>
    {!!Object.keys(proofs).length && <div className="proof-list"><h3>Recorded evidence</h3>
      {Object.entries(proofs).filter(([s, p]) => SKILLS.includes(s) && typeof p?.note === 'string').map(([s, p]) => <div className="proof-entry" key={s}>
        <b>{s}</b><p>{p.note}</p><p className="fine">{profile.skills.includes(s) ? 'Confirmed in profile' : 'Not currently in profile'}</p>
        <button className="text-button" onClick={() => { setSkill(s); setNote(p.note); setConfirmed(false); setMessage('Review the example above before saving.'); }}>Edit evidence for {s}</button>{' · '}
        <button className="text-button" onClick={() => {
          setProfile(old => { const next = { ...(old.skillProofs || {}) }; delete next[s]; return { ...old, skillProofs: next }; });
          if (skill === s) { setNote(''); setConfirmed(false); }
          setMessage('Evidence removed. Profile skills are unchanged.');
        }}>Remove evidence for {s}</button>
      </div>)}</div>}
  </section>;
}
