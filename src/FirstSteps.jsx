import React, { useMemo, useState } from 'react';
import { assistedScenario, firstSteps } from './lib/first-steps.js';
import { safeUrl } from './lib/matching.js';
import TaskFocus from './TaskFocus.jsx';
import { skillNextStep } from './lib/skill-next-step.js';
import CareerGuide from './CareerGuide.jsx';
import DailyPlan from './DailyPlan.jsx';

export default function FirstSteps({ profile, jobs, now, loading, onEdit, onNavigate, practiceStore, setPracticeStore, onOpenJob, onResume, onAddPractice, saved }) {
  const [example, setExample] = useState(false);
  const [step, setStep] = useState(0);
  const [simple, setSimple] = useState(true);
  const [aiSkill, setAiSkill] = useState('');
  const [practiceSkill, setPracticeSkill] = useState('');
  const result = useMemo(() => !loading && (!profile.isSample || example)
    ? firstSteps(jobs, profile, now) : null, [jobs, profile, now, loading, example]);
  const suggestion = result?.suggestion;
  const selectedAiSkill = result?.aiSkills.includes(aiSkill) ? aiSkill : '';
  const scenario = useMemo(() => selectedAiSkill ? assistedScenario(jobs, profile, selectedAiSkill, now) : null,
    [jobs, profile, selectedAiSkill, now]);
  const selectedPractice = result?.aiSkills.includes(practiceSkill) ? practiceSkill :
    suggestion?.skill || result?.aiSkills[0] || '';
  const nextStep = useMemo(() => selectedPractice ? skillNextStep(jobs, profile, selectedPractice, now) : null,
    [jobs, profile, selectedPractice, now]);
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
      <ol className="journey-preview" aria-label="How it works">
        <li><strong>1 · Add your skills</strong><span>Import a resume or enter skills.</span></li>
        <li><strong>2 · Review a role</strong><span>See matching skills and gaps.</span></li>
        <li><strong>3 · Practise and apply</strong><span>Review your work before adding it to your resume.</span></li>
      </ol>
    </div>
    {result && <DailyPlan key={profile.isSample ? 'sample' : (profile.field || '') + ':' + (profile.headline || '')}
      jobs={jobs} profile={profile} now={now} store={practiceStore} setStore={setPracticeStore} onOpen={onOpenJob} onResume={onResume} onAddPractice={onAddPractice} onEdit={onEdit} saved={saved}/>}
    {result && <details className="first-more"><summary>Advanced career tools and explanations</summary>
    {result && <CareerGuide key={profile.isSample ? 'sample' : (profile.field || '') + ':' + (profile.headline || '')}
      jobs={jobs} profile={profile} now={now} onNavigate={onNavigate} practiceStore={practiceStore} setPracticeStore={setPracticeStore}/>}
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
      {nextStep && <section className="first-result" aria-labelledby="ai-next-step">
        <h3 id="ai-next-step">How can I prepare for AI changing my work?</h3>
        <p>Pick a skill from the job ads and try a small exercise. AI can help draft a solution. You still need to check it and explain your decisions.</p>
        <label className="field-label">Skill to practise
          <select value={selectedPractice} onChange={event => setPracticeSkill(event.target.value)}>
            {result.aiSkills.map(skill => <option key={skill}>{skill}</option>)}
          </select>
        </label>
        <p className="fine">{nextStep.matches.length} recent ads in your country scope mention {selectedPractice}. Mentions can be incomplete or optional.</p>
        <ol>
          <li><strong>Try it yourself.</strong> {nextStep.exercise.prompt}</li>
          <li><strong>Use AI as a helper if you want.</strong> Ask it for a draft or a different approach using fictional data.</li>
          <li><strong>Check the result.</strong> {nextStep.exercise.check} Explain what you would change and why.</li>
        </ol>
        <details><summary>See job ads mentioning this skill</summary>
          <ul>{nextStep.matches.slice(0, 3).map(job => <li key={job.id}>{safeUrl(job.url)
            ? <a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company}</a>
            : job.title} · {job.source}</li>)}</ul>
        </details>
        <p className="fine">This exercise cannot predict job loss or guarantee job security. Your confirmed skills stay unchanged.</p>
      </section>}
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
    </details>}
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
