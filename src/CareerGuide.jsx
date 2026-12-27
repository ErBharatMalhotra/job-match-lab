import React, { useMemo, useRef, useState } from 'react';
import { JOB_FIELDS, classifyField } from './lib/fields.js';
import { careerGuidance, evaluateScenario, GUIDE_CATEGORIES, SAMPLE_ANSWERS } from './lib/career-guide.js';
import { safeUrl } from './lib/matching.js';

export default function CareerGuide({ jobs, profile, now, onNavigate, practiceStore, setPracticeStore }) {
  const detected = JOB_FIELDS.includes(profile.field) ? profile.field : classifyField(profile.headline || '');
  const saved = profile.isSample ? {} : practiceStore?.careerGuidePreferences || {};
  const [field, setField] = useState(JOB_FIELDS.includes(saved.field) ? saved.field : detected);
  const [priority, setPriority] = useState(['balanced','growth','explore','judgment'].includes(saved.priority) ? saved.priority : 'balanced');
  const [hours, setHours] = useState(Number.isFinite(saved.hours) && saved.hours >= 0 && saved.hours <= 1000 ? saved.hours : 10);
  const [assumeAssistance, setAssumeAssistance] = useState(typeof saved.assumeAssistance === 'boolean' ? saved.assumeAssistance : true);
  const savePreference = change => {
    if (!profile.isSample) setPracticeStore(old => ({ ...old, careerGuidePreferences: {
      ...old.careerGuidePreferences, ...change
    } }));
  };
  const [practiceField, setPracticeField] = useState('');
  const [sampleAnswers, setSampleAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  const scenarioRef = useRef(null);
  const guide = useMemo(() => careerGuidance(jobs, profile, { field, priority, hours, assumeAssistance, now }),
    [jobs, profile, field, priority, hours, assumeAssistance, now]);
  const scenarioField = practiceField || guide.main?.field || field;
  const draftKey = 'career-guide:' + scenarioField;
  const answer = profile.isSample ? sampleAnswers[scenarioField] || '' : practiceStore?.guidedDrafts?.[draftKey]?.text || '';
  const setAnswer = text => {
    if (profile.isSample) setSampleAnswers(old => ({ ...old, [scenarioField]: text }));
    else setPracticeStore(old => ({ ...old, guidedDrafts: { ...old.guidedDrafts, [draftKey]: { text, reviewed: [] } } }));
  };
  const category = GUIDE_CATEGORIES[field];
  const sample = SAMPLE_ANSWERS[JOB_FIELDS.indexOf(scenarioField)];
  const feedback = checked === scenarioField ? evaluateScenario(scenarioField, answer) : null;
  const { main, alternative } = guide;
  return <section className="first-result career-guide" aria-labelledby="career-guide-title">
    <p className="first-kicker">CAREER GUIDE</p>
    <h2 id="career-guide-title">Your next career step</h2>
    <p>Explore skills for your current field and other remote roles. AI can assist with some tasks; people still need to check the work and make decisions.</p>
    <details><summary>Adjust my preferences</summary><div className="first-actions">
      <label className="field-label">Your current field
        <select value={field} onChange={e => { setField(e.target.value); savePreference({ field:e.target.value }); setPracticeField(''); setChecked(false); }}>
          {JOB_FIELDS.map(f => <option key={f}>{f}</option>)}
        </select>
      </label>
      <label className="field-label">Priority
        <select value={priority} onChange={e => { setPriority(e.target.value); savePreference({ priority:e.target.value }); }}>
          <option value="balanced">Balanced</option><option value="growth">Grow in my field</option>
          <option value="explore">Explore another field</option><option value="judgment">Human decisions</option>
        </select>
      </label>
      <label className="field-label">Practice time (hours)
        <input type="number" min="0" max="1000" value={hours} onChange={e => { const value = Math.max(0, Math.min(1000, Number(e.target.value))); setHours(value); savePreference({ hours:value }); }}/>
      </label>
    </div>
    <label className="kit-check"><input type="checkbox" checked={assumeAssistance}
      onChange={e => { setAssumeAssistance(e.target.checked); savePreference({ assumeAssistance:e.target.checked }); }}/> Assume AI helps with routine drafts</label>
    <p className="fine">This is a planning assumption. It does not measure whether AI can do your job.</p>
    </details>
    {main ? <div aria-live="polite">
      <h3>Suggested skill · {main.skill}</h3>
      <p>{main.type === 'grow' ? 'Grow in your field' : 'Explore another field'} · {main.field}</p>
      <p>{main.matches.length} recent, location supported job ads mention this skill. A two hour practice session is a starting estimate.</p>
      <details><summary>Why this suggestion?</summary>
        <p>We compare detected skill mentions, overlap with your confirmed skills, field and your selected priority. When enabled, the draft assumption adds weight to editorial examples of skills used for human decisions. These are examples from the index, not a hiring prediction.</p>
        <p>Example decision · {main.judgment}. This is general guidance for the field.</p>
        <ul>{main.matches.slice(0, 5).map(job => <li key={job.id}><a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company}</a> · {job.source}</li>)}</ul>
      </details>
      {alternative && <details><summary>Another option · {alternative.skill} in {alternative.field}</summary>
        <p>{alternative.matches.length} recent ads mention this skill.</p>
        <ul>{alternative.matches.slice(0, 5).map(job => <li key={job.id}><a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company}</a> · {job.source}</li>)}</ul>
      </details>}
      <div className="first-actions"><button className="button secondary" onClick={() => { setPracticeField(main.field); setChecked(false); if (scenarioRef.current) scenarioRef.current.open = true; }}>Practice in this field</button>
      <button className="button secondary" onClick={() => onNavigate('decision')}>Compare learning options</button></div>
    </div> : <p role="status">No suggestion fits the available evidence and practice time. Review your skills or try a larger time budget.</p>}
    <details><summary>Explain this field simply</summary>
      <p><strong>Example AI assistance</strong> · AI might help {category.task}.</p>
      <p><strong>Human decision</strong> · You may need to {category.judgment}.</p>
      <p className="fine">General editorial example for this field. It is not a verified map of your role or a prediction of job loss. {guide.listings} recent ads in this field have usable skill mentions.</p>
      <p><a href="https://www.onetonline.org/" target="_blank" rel="noreferrer">Explore occupational descriptions on O*NET</a></p>
    </details>
    <details ref={scenarioRef}><summary>Try a practical scenario</summary>
      <label className="field-label">Practice field<select value={scenarioField} onChange={e => {
        setPracticeField(e.target.value); setChecked(false);
      }}>{JOB_FIELDS.map(f => <option key={f}>{f}</option>)}</select></label>
      <p>{GUIDE_CATEGORIES[scenarioField].scenario}</p>
      <label className="field-label">Your response
        <textarea rows="4" maxLength="4000" value={answer} onChange={e => { setAnswer(e.target.value); setChecked(false); }}/>
      </label>
      <button className="button secondary" disabled={!answer.trim()} onClick={() => setChecked(scenarioField)}>Check response</button>
      {feedback && <div role="status"><ul>{feedback.map(item => <li key={item.label}>{item.detected ? 'Keyword found' : 'Review'} · {item.label}</li>)}</ul></div>}
      <details><summary>See sample answer</summary><p>{sample}</p></details>
      <p className="fine">Checks look for words only. They can miss good answers or flag weak ones. Practice does not change your confirmed skills.</p>
    </details>
    <p className="fine">Guidance uses recent indexed mentions and general task examples. AI assistance is hypothetical. No skill guarantees job security.</p>
  </section>;
}
