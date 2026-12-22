import React, { useMemo, useState } from 'react';
import { COMPANY_PATHS, STAGE_LABELS, PUBLISHED_EXAMPLES } from './lib/company-paths.js';
import { getCompanyStages } from './lib/company-exercises.js';

const taskKey = (id, stage, task) => id + ':' + stage + ':' + task;
const finished = (stages, id, answers, index) => stages[index].tasks.every((_, task) =>
  answers[taskKey(id, index, task)]?.reviewed === true);

function Exercise({ task, answer = {}, onChange, number }) {
  const value = answer.value ?? '';
  const reviewed = answer.reviewed === true;
  const hasOptions = task.type === 'choice' || task.type === 'preference';
  const canReview = hasOptions ? Number.isInteger(value) : String(value).trim().length > 0;
  const changeValue = value => onChange({ value, reviewed:false, checks:[] });
  const checks = Array.isArray(answer.checks) ? answer.checks : [];
  return <article className="panel content-panel company-exercise">
    <div className="eyebrow">EXERCISE {number} · {task.type === 'choice' ? 'MULTIPLE CHOICE' : task.type === 'preference' ? 'WORK PREFERENCE' : task.type === 'reflection' ? 'REFLECTION' : 'WRITTEN RESPONSE'}</div>
    <h3>{task.prompt}</h3>
    {hasOptions ? <fieldset className="practice-options"><legend>{task.type === 'preference' ? 'Choose the closer preference' : 'Choose one answer'}</legend>
      {task.options.map((option, index) => <label key={option} className={value === index ? 'chosen' : ''}>
        <input type="radio" name={'exercise-' + number} checked={value === index} onChange={() => changeValue(index)}/><span>{option}</span>
      </label>)}
    </fieldset> : <label className="company-response">Your response
      <textarea value={value} maxLength={2000} rows={5} onChange={event => changeValue(event.target.value)}
        placeholder="Write a practice response. Avoid personal or confidential details."/>
    </label>}
    {!reviewed && <button className="button primary" disabled={!canReview} onClick={() => onChange({ ...answer, value, reviewed:true, checks:[] })}>
      {task.type === 'choice' ? 'Check answer' : 'Review response'}
    </button>}
    {reviewed && <div className="company-feedback" aria-live="polite">
      {task.type === 'choice' ? <>
        <b>{value === task.correct ? 'Correct' : 'Review this answer'}</b>
        <p>Suggested answer · {task.options[task.correct]}</p><p>{task.explanation}</p>
      </> : task.type === 'preference' ? <><b>Preference saved</b><p>{task.explanation}</p>
        <p>Work preferences have no correct answer or hiring score.</p></> :
        task.type === 'reflection' ? <p>Reflection saved. Work preferences have no correct answer or hiring score.</p> : <>
        <b>Self-review checklist</b><p>Compare your response with these points. This is a self-review.</p>
        {task.rubric.map((point, index) => <label className="company-check" key={point}>
          <input type="checkbox" checked={checks.includes(index)} onChange={event => onChange({
            ...answer, checks:event.target.checked ? [...checks, index] : checks.filter(i => i !== index)
          })}/>{point}
        </label>)}
      </>}
      <button className="button secondary" onClick={() => onChange({ ...answer, reviewed:false, checks:[] })}>Edit and retry</button>
    </div>}
  </article>;
}

export default function CompanyPaths({ store, setStore, onBack, onLab, initialPath = '', initialStage = 0 }) {
  const [search, setSearch] = useState('');
  const [pathId, setPathId] = useState(initialPath);
  const [stageIndex, setStageIndex] = useState(initialStage);
  const [reset, setReset] = useState(false);
  const answers = store.companyAnswers || {};
  const path = COMPANY_PATHS.find(item => item.id === pathId);
  const stages = useMemo(() => path ? getCompanyStages(path) : [], [path]);
  const setAnswer = (key, answer) => setStore(old => ({
    ...old, companyAnswers:{ ...(old.companyAnswers || {}), [key]:answer }
  }));
  const open = item => {
    const items = getCompanyStages(item);
    const next = items.findIndex((stage, index) => !stage.optional && !finished(items, item.id, answers, index));
    setStageIndex(Math.max(0, next)); setPathId(item.id); setReset(false);
  };
  const filtered = COMPANY_PATHS.filter(item =>
    (item.name + ' ' + item.role + ' ' + item.stages.map(s => STAGE_LABELS[s]).join(' ')).toLowerCase().includes(search.toLowerCase().trim()));
  const resetPath = () => {
    setStore(old => ({ ...old, companyAnswers:Object.fromEntries(
      Object.entries(old.companyAnswers || {}).filter(([key]) => !key.startsWith(pathId + ':'))
    ) }));
    setStageIndex(0); setReset(false);
  };
  if (!path) return <>
    <div className="detail-actions"><button className="button secondary" onClick={onBack}>Back to practice packs</button></div>
    <section className="panel content-panel">
      <h2>Company practice paths</h2>
      <p>50 role-focused paths with original exercises. Stages are suggested practice sequences. Actual hiring rounds vary by role and location.</p>
      <label className="company-response">Search companies, roles or skills
        <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Try Wishup, finance or English"/>
      </label>
      <p className="fine">{filtered.length} of {COMPANY_PATHS.length} paths</p>
    </section>
    <div className="practice-grid">{filtered.map(item => {
      const items = getCompanyStages(item);
      const count = items.filter((_, index) => finished(items, item.id, answers, index)).length;
      return <article className="panel content-panel practice-card" key={item.id}>
        <div className="eyebrow">{count} / {items.length} STAGES REVIEWED</div>
        <h3>{item.name}</h3><p>{item.role.trim()}</p>
        <p className="fine">{item.stages.map(s => STAGE_LABELS[s]).join(' · ')}</p>
        <button className="button primary" onClick={() => open(item)}>{count ? 'Resume path' : 'Open path'}</button>
      </article>;
    })}</div>
    {!filtered.length && <p className="notice">No matching paths. Try a different company or skill.</p>}
  </>;
  const stage = stages[stageIndex];
  return <>
    <div className="detail-actions"><button className="button secondary" onClick={() => { setPathId(''); setReset(false); }}>All company paths</button></div>
    <section className="panel content-panel">
      <div className="eyebrow">INDEPENDENT PRACTICE PATH</div>
      <h2>{path.name} · {path.role.trim()}</h2>
      <p>{path.scope}</p><a href={path.source} target="_blank" rel="noreferrer">Read public source ↗</a>
      {PUBLISHED_EXAMPLES[path.id] && <div className="company-feedback">
        <b>Published process example</b><p>{PUBLISHED_EXAMPLES[path.id]}</p>
        <p className="fine">Source reviewed 22 Dec 2026. Check your invitation for the current role-specific process.</p>
      </div>}
      <p className="fine">Our stages and exercises are suggested practice. They do not reproduce employer tests or guarantee a hiring sequence.</p>
      <div className="company-stage-list" role="group" aria-label="Practice stages">
        {stages.map((item, index) => <button key={item.type} className={'button ' + (stageIndex === index ? 'primary' : 'secondary')}
          aria-pressed={stageIndex === index} onClick={() => setStageIndex(index)}>
          {index + 1}. {item.label}{item.optional ? ' (optional)' : ''}{finished(stages, pathId, answers, index) ? ' ✓' : ''}
        </button>)}
      </div>
    </section>
    <h3>Stage {stageIndex + 1} · {stage.label}</h3>
    {['coding','sql'].includes(stage.type) && <div className="detail-actions">
      <button className="button secondary" onClick={() => onLab({
        pathId, stageIndex, language:stage.type === 'sql' ? 'SQL' : 'JavaScript'
      })}>Open executable lab</button>
    </div>}
    {stage.tasks.map((task, index) => {
      const key = taskKey(pathId, stageIndex, index);
      return <Exercise key={key} task={task} number={index + 1} answer={answers[key]} onChange={answer => setAnswer(key, answer)}/>;
    })}
    <div className="detail-actions">
      <button className="button secondary" disabled={stageIndex === 0} onClick={() => setStageIndex(i => i - 1)}>Previous stage</button>
      {stageIndex < stages.length - 1 && <button className="button primary" onClick={() => setStageIndex(i => i + 1)}>Next stage</button>}
      <button className="button secondary" onClick={() => setReset(true)}>Reset this path</button>
    </div>
    {reset && <div className="practice-confirm"><p>Delete saved responses for this path?</p>
      <button className="button secondary" onClick={resetPath}>Confirm reset</button> <button className="button secondary" onClick={() => setReset(false)}>Cancel</button></div>}
  </>;
}
