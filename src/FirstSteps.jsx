import React, { useMemo, useState } from 'react';
import { assistedScenario, firstSteps } from './lib/first-steps.js';
import { safeUrl } from './lib/matching.js';
import TaskFocus from './TaskFocus.jsx';

export default function FirstSteps({ profile, jobs, now, loading, onEdit, onNavigate }) {
  const [example, setExample] = useState(false);
  const [step, setStep] = useState(0);
  const [simple, setSimple] = useState(true);
  const [aiSkill, setAiSkill] = useState('');
  const result = useMemo(() => !loading && (!profile.isSample || example)
    ? firstSteps(jobs, profile, now) : null, [jobs, profile, now, loading, example]);
  const suggestion = result?.suggestion;
  const selectedAiSkill = result?.aiSkills.includes(aiSkill) ? aiSkill : '';
  const scenario = useMemo(() => selectedAiSkill ? assistedScenario(jobs, profile, selectedAiSkill, now) : null,
    [jobs, profile, selectedAiSkill, now]);
  return <section className="first-steps" aria-labelledby="start-title">
    <div className="first-intro">
      <p className="first-kicker">JOB MATCH LAB · GET STARTED</p>
      <h1 id="start-title">Find your next remote job step</h1>
      <p>Use your skills to explore remote jobs and see what you could learn next.</p>
      <div className="first-actions">
        <button className="button primary" onClick={onEdit}>{profile.isSample ? 'Add my resume or skills' : 'Review my profile'}</button>
        {profile.isSample && <button className="button secondary" onClick={() => { setExample(true); setStep(0); }}>Try a sample</button>}
      </div>
      <p className="fine">No signup needed. Resume import is local. Review your skills before saving.</p>
    </div>
    {result && <div className="first-result">
      <div className="section-heading"><h2>{profile.isSample ? 'Sample result' : 'Your first result'}</h2>
        <button className="text-button" aria-pressed={simple} onClick={() => setSimple(!simple)}>{simple ? 'Show detail' : 'Explain simply'}</button></div>
      {profile.isSample && <p className="fine">Uses example skills and country, not your own profile.</p>}
      {!result.comparable ? <p>No recent listings with usable skill mentions and location evidence for {profile.country}. Try another country or browse the explorer.</p> : <>
        <p>In {profile.country}, <strong>{result.covered} of {result.comparable}</strong> recent job ads mention only skills already in your profile, based on what we could identify.</p>
        {suggestion ? <>
          <h3>Explore learning {suggestion.skill}</h3>
          <p>If you learned {suggestion.skill}, <strong>{suggestion.jobs.length} more job ads</strong> would have all their detected skills covered.</p>
          <details open={!simple}><summary>Why this suggestion?</summary>
            <p>{simple ? 'These listings mention this skill and no other detected skill is missing from your profile.' :
              'We count recent, location-supported listings with at least one detected mention. We rank single missing skills by the number of listings whose detected mentions would all be covered, breaking ties alphabetically.'}</p>
            <ul>{suggestion.jobs.slice(0, 5).map(job => <li key={job.id}>{safeUrl(job.url)
              ? <a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company}</a>
              : <>{job.title} · {job.company}</>} · {job.source}</li>)}</ul>
          </details>
        </> : <p>No single additional skill completes another listing's detected mentions in this set. Explore the full learning planner for combinations.</p>}
      </>}
      <p className="fine">Skill mentions can be incomplete. This is not an eligibility or hiring prediction. Learning is hypothetical.</p>
      {!!result.aiSkills.length && <details><summary>What if AI helps with a task?</summary>
        <p>Choose a skill to explore a hypothetical assumption. This does not change your profile or establish that AI can do the work.</p>
        <label className="field-label">Assume AI assists with
          <select value={selectedAiSkill} onChange={event => setAiSkill(event.target.value)}>
            <option value="">Choose a skill</option>
            {result.aiSkills.map(skill => <option key={skill}>{skill}</option>)}
          </select>
        </label>
        {scenario && <p role="status">{scenario.mentions} listings mention {selectedAiSkill}. In {scenario.withAssistance} of them,
          {' '}all other detected mentions are already in your profile. You still need to verify the skill and the role's requirements.</p>}
      </details>}
      <TaskFocus jobs={jobs} profile={profile} now={now}/>
      <div className="first-actions"><button className="button primary" onClick={() => onNavigate('discover')}>Browse remote jobs</button>
        <button className="button secondary" onClick={() => onNavigate('decision')}>Explore learning options</button></div>
    </div>}
    {profile.isSample && example && <div className="first-result" aria-label="Guided example">
      <p className="first-kicker">GUIDED EXAMPLE · STEP {step + 1} OF 3</p>
      <h2>{['Start with a profile', 'Check the evidence', 'Choose your next step'][step]}</h2>
      <p>{['The sample uses example skills. Add your own profile when ready.',
        'Open Why this suggestion above to inspect original listings. The count uses detected mentions and location evidence.',
        'Browse jobs or compare learning options. You can change your learning budget in the full planner.'][step]}</p>
      <div className="first-actions">
        <button className="button secondary" disabled={!step} onClick={() => setStep(step - 1)}>Previous</button>
        {step < 2 ? <button className="button primary" onClick={() => setStep(step + 1)}>Next step</button>
          : <button className="button primary" onClick={() => { setStep(0); setExample(false); }}>Finish example</button>}
        <button className="text-button" onClick={() => { setStep(0); setExample(false); }}>Exit example</button>
      </div>
    </div>}
    <details className="first-more"><summary>More workspace tools</summary>
      <p>Use the full planner, resume editor, application tracker and practice tools whenever you need them.</p>
      <div className="first-actions">{[['simulator','Skill simulator'], ['resume','Resume studio'], ['applications','Applications'], ['ats','ATS checker'], ['practice','Assessment practice']].map(([id, label]) =>
        <button key={id} className="button secondary" onClick={() => onNavigate(id)}>{label}</button>)}</div>
    </details>
    {loading && <p role="status">Loading the job index…</p>}
  </section>;
}
