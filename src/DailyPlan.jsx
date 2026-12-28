import React, { useMemo, useState } from 'react';
import { dailyPlan } from './lib/daily-plan.js';
import { localDay } from './lib/application-activity.js';
import { safeUrl } from './lib/matching.js';
import { GUIDE_CATEGORIES } from './lib/career-guide.js';
import { jobField } from './lib/fields.js';

export default function DailyPlan({ jobs, profile, now, store, setStore, onOpen, onResume, onEdit, saved }) {
  const day = localDay(now);
  const [sampleState, setSampleState] = useState({});
  const [sampleDrafts, setSampleDrafts] = useState({});
  const state = profile.isSample ? sampleState : store?.dailyPlanState || {};
  const minutes = [15,30,60].includes(state.minutes) ? state.minutes : 30;
  const done = state.day === day && Array.isArray(state.reviewed) ? state.reviewed : [];
  const practiceDone = state.day === day ? state.practice || '' : '';
  const update = change => {
    const next = old => ({ ...(old.day === day ? old : { day, minutes, reviewed:[], practice:'' }), ...change });
    if (profile.isSample) setSampleState(next);
    else setStore(old => ({ ...old, dailyPlanState:next(old.dailyPlanState || {}) }));
  };
  const plan = useMemo(() => dailyPlan(jobs, profile, { now, minutes, saved }), [jobs, profile, now, minutes, saved]);
  const next = plan.shortlist.find(row => !done.includes(row.job.id));
  const field = next && GUIDE_CATEGORIES[jobField(next.job)];
  const draftKey = plan.practice ? 'daily-plan:' + plan.practice.skill : '';
  const draft = profile.isSample ? sampleDrafts[draftKey] || '' : store?.guidedDrafts?.[draftKey]?.text || '';
  const saveDraft = text => {
    if (profile.isSample) setSampleDrafts(old => ({ ...old, [draftKey]:text }));
    else setStore(old => ({ ...old, guidedDrafts:{ ...old.guidedDrafts, [draftKey]:{ text, reviewed:[] } } }));
    if (practiceDone) update({ practice:'' });
  };
  const exportDraft = () => {
    if (!draft.trim() || !plan.practice || profile.isSample) return;
    const text = `Practice sample: ${plan.practice.skill}\n\nTask: ${plan.practice.exercise.prompt}\n\nMy work:\n${draft}\n\nSelf-directed practice, not employment or certification.`;
    const url = URL.createObjectURL(new Blob([text], { type:'text/plain' }));
    const link = document.createElement('a'); link.href = url; link.download = 'practice-sample.txt'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <section className="first-result daily-plan" aria-labelledby="daily-plan-title">
    <p className="first-kicker">DAILY WORK PLAN</p><h2 id="daily-plan-title">Your next {minutes} minutes</h2>
    <p>{profile.isSample ? 'Example plan using sample skills and country.' : `A review queue for ${profile.country}.`}
      {' '}Choose what you have time for today.</p>
    <label className="field-label">Time available<select value={minutes} onChange={e => update({ minutes:Number(e.target.value) })}>
      {[15,30,60].map(n => <option key={n} value={n}>{n} minutes</option>)}
    </select></label>
    {plan.shortlist.length ? <>
      <p role="status"><strong>{done.filter(id => plan.shortlist.some(row => row.job.id === id)).length} of {plan.shortlist.length} reviews done</strong>
        {' '}· about {plan.estimatedMinutes} minutes of suggested work.</p>
      {next && <p><strong>Next up</strong> · Review {next.job.title} at {next.job.company}.</p>}
      <ol>{plan.shortlist.map(row => <li key={row.job.id}>
        <strong>{row.job.title} · {row.job.company}</strong> {done.includes(row.job.id) && <span>· Reviewed</span>}
        <p>{row.matches.length ? `Your profile matches ${row.matches.join(', ')} in the detected mentions.` : 'Same field as your profile. No detected skill match yet.'}
          {row.gaps.length > 0 && ` Check required cues for ${row.gaps.join(', ')}.`}
          {!row.hasRequired && ' Required skills could not be identified reliably.'}</p>
        <p className="fine">{row.job.source} · {row.demonstrated.length ? `Resume text mentions ${row.demonstrated.join(', ')}.` : 'No matching resume bullet detected.'}</p>
        <div className="first-actions"><button className="button secondary" onClick={() => onOpen(row.job)}>Review listing</button>
          <button className="text-button" onClick={() => onResume(row.job.id)}>Review resume for role</button>
          <button className="text-button" onClick={() => update({ reviewed:done.includes(row.job.id) ? done.filter(id => id !== row.job.id) : [...done, row.job.id].slice(-100) })}>
            {done.includes(row.job.id) ? 'Undo review' : 'Mark reviewed'}</button>
          <a href={safeUrl(row.job.url)} target="_blank" rel="noreferrer">Original source</a></div>
      </li>)}</ol>
      {plan.practice && <section><h3>Practice next · {plan.practice.skill}</h3>
        <p>{plan.practice.exercise.prompt}</p><p><strong>Check your work</strong> · {plan.practice.exercise.check}</p>
        <details><summary>Why this practice?</summary><p>{plan.practice.matches.length} shortlisted ads have a detected required cue for {plan.practice.skill}.</p>
          <ul>{plan.practice.matches.map(job => <li key={job.id}><a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company}</a></li>)}</ul>
        </details>
        <label className="field-label">Your practice work<textarea rows="4" maxLength="12000" value={draft} onChange={e => saveDraft(e.target.value)}/></label>
        <button className="text-button" disabled={!draft.trim()} onClick={() => update({ practice:practiceDone === plan.practice.skill ? '' : plan.practice.skill })}>
          {practiceDone === plan.practice.skill ? 'Undo practice check' : 'Mark practice done'}</button>
        <button className="text-button" disabled={!draft.trim() || profile.isSample} onClick={exportDraft}>Export practice sample</button>
        <p className="fine">Review your work against the check before marking it done. Practice completion does not add a confirmed skill.</p>
      </section>}
      {field && <details><summary>How might AI help with this role?</summary>
        <p>General example for this field · AI might help {field.task}. You may need to {field.judgment}.</p>
        <p className="fine">This is an editorial example, not a prediction about this job.</p>
      </details>}
    </> : <p role="status">No recent location supported listings with usable skill mentions matched this profile. Review your country and skills or browse the index.</p>}
    <button className="text-button" onClick={onEdit}>Review my profile</button>
    <p className="fine">Review times are estimates. Skill mentions may be incomplete and do not establish eligibility or hiring chances.</p>
  </section>;
}
