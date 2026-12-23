import React, { lazy, Suspense, useEffect, useState } from 'react';
import { BookOpen, Building2, Code2 } from 'lucide-react';
import { PRACTICE_PACKS, getPracticePack } from './lib/practice-packs.js';
import { createPracticeAttempt, scorePractice, updatePractice } from './lib/practice-engine.js';
import CompanyPaths from './CompanyPaths.jsx';
import ExecutableLab from './ExecutableLab.jsx';
import GuidedPractice from './GuidedPractice.jsx';
import { guidedTask } from './lib/guided-practice.js';
import { practiceSkills, practiceRecommendations } from './lib/practice-impact.js';
const QuestionBank = lazy(() => import('./QuestionBank.jsx'));

function remaining(deadline, time) {
  const seconds = Math.max(0, Math.ceil((deadline - time) / 1000));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
export default function PracticeLab({ store, setStore, storageWarning, onSimulate, initialTaskId, onReturnPlanner }) {
  const [view, setView] = useState(initialTaskId ? (guidedTask(initialTaskId) ? 'guided' : 'lab') : 'catalog');
  const [resultId, setResultId] = useState('latest');
  const [mode, setMode] = useState('study');
  const [confirm, setConfirm] = useState('');
  const [labReturn, setLabReturn] = useState(initialTaskId ? { fromPlanner:true, taskId:initialTaskId } : null);
  const [time, setTime] = useState(Date.now);
  const active = store.active;
  const send = action => setStore(old => updatePractice(old, action, Date.now()));
  useEffect(() => {
    if (!active?.deadline) return;
    const tick = () => {
      const now = Date.now();
      setTime(now);
      if (now >= active.deadline) {
        setStore(old => updatePractice(old, { type:'tick' }, now));
        setResultId('latest');
        setView('result');
        setConfirm('');
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [active?.deadline, setStore]);
  const start = packId => {
    const attempt = createPracticeAttempt(packId, mode);
    if (!attempt) return;
    setStore(old => old.active ? old : { ...old, active:attempt });
    setTime(Date.now()); setConfirm(''); setView('session');
  };
  const finish = () => { send({ type:'finish' }); setResultId('latest'); setConfirm(''); setView('result'); };
  const result = resultId === 'latest' ? store.history?.[0] : store.history?.find(item => item.id === resultId);
  const question = active?.questions[active.index];
  const score = result ? scorePractice(result) : null;
  return <div className="subpage practice-lab">
    <div className="page-intro"><div className="eyebrow">CAREER PREPARATION</div><h1>Assessment practice</h1>
      <p>Practice original questions, review explanations and track your progress locally.</p></div>
    <p className="notice practice-disclaimer">Independent multiple-choice practice. Company names describe the preparation focus. These packs are not official assessments or predictions of hiring results. Coding exercises are reasoning questions without a code runner.</p>
    {storageWarning && <p className="notice">Browser storage is unavailable. Progress may be lost when you leave.</p>}
    {view === 'paths' && <CompanyPaths store={store} setStore={setStore} onBack={() => { setLabReturn(null); setView('catalog'); }}
      initialPath={labReturn?.pathId} initialStage={labReturn?.stageIndex}
      onLab={context => { setLabReturn(context); setView('lab'); }}/>}
    {view === 'bank' && <Suspense fallback={<p>Loading question bank…</p>}><QuestionBank store={store} setStore={setStore}
      onBack={() => setView('catalog')} onLab={taskId => { setLabReturn({ bank:true, taskId }); setView('lab'); }}/></Suspense>}
    {view === 'guided' && <GuidedPractice id={labReturn?.taskId} store={store} setStore={setStore}
      onBack={onReturnPlanner} onSimulate={onSimulate}/>}
    {view === 'lab' && <ExecutableLab store={store} setStore={setStore} onSimulate={onSimulate} initialLanguage={labReturn?.language}
      initialTaskId={labReturn?.taskId} backLabel={labReturn?.fromPlanner ? 'Back to skill simulator' : labReturn?.bank ? 'Back to question bank' : undefined}
      onBack={() => { if (labReturn?.fromPlanner) onReturnPlanner?.(); else if (labReturn?.fromResult) setView('result'); else if (labReturn?.bank) setView('bank'); else if (labReturn) setView('paths'); else setView('catalog'); }}/>}
    {view === 'catalog' && <>
      {!!practiceSkills(store.labEvidence).length && <section className="panel content-panel">
        <div className="eyebrow">PRACTICE TO JOBS</div><h2>Explore your practiced skills</h2>
        <p>These skills appeared in exercises that passed local checks. Explore hypothetical job coverage without changing your profile.</p>
        {practiceSkills(store.labEvidence).map(skill => <button key={skill} className="button secondary" onClick={() => onSimulate([skill])}>Simulate {skill}</button>)}
      </section>}
      <div className="practice-entry-grid">
      <section className="panel content-panel practice-entry">
        <span className="practice-entry-icon"><BookOpen size={20} aria-hidden="true"/></span>
        <h2>Question bank · 1,450 exercises</h2>
        <p>Browse aptitude, reasoning, English, work scenarios, preferences, company cases and runnable coding and SQL variants.</p>
        <button className="button secondary" onClick={() => { setLabReturn(null); setView('bank'); }}>Explore question bank</button>
      </section>
      <section className="panel content-panel practice-entry">
        <span className="practice-entry-icon"><Building2 size={20} aria-hidden="true"/></span>
        <h2>Company practice paths</h2>
        <p>Explore 50 role-focused paths with writing, reasoning, work scenarios and role exercises.</p>
        <button className="button secondary" onClick={() => { setLabReturn(null); setView('paths'); }}>Explore company paths</button>
      </section>
      <section className="panel content-panel practice-entry">
        <span className="practice-entry-icon"><Code2 size={20} aria-hidden="true"/></span>
        <h2>Code & SQL lab</h2><p>Run JavaScript and SQLite exercises against local test cases.</p>
        <button className="button secondary" onClick={() => { setLabReturn(null); setView('lab'); }}>Open code & SQL lab</button>
      </section>
      </div>
      {active && <section className="panel content-panel practice-active"><h2>Practice in progress</h2>
        <p>{getPracticePack(active.packId)?.title} · {active.mode === 'timed' ? 'Timed' : 'Study'}</p>
        <div className="detail-actions"><button className="button primary" onClick={() => setView('session')}>Resume practice</button>
          <button className="button secondary" onClick={() => setConfirm('discard')}>Discard attempt</button></div>
        {confirm === 'discard' && <div className="detail-actions"><span>Discard this unfinished attempt?</span>
          <button className="button secondary" onClick={() => { send({ type:'discard' }); setConfirm(''); }}>Confirm discard</button>
          <button className="button secondary" onClick={() => setConfirm('')}>Cancel</button></div>}
      </section>}
      <section className="panel content-panel"><h2>Practice mode</h2>
        <div className="practice-modes" role="group" aria-label="Practice mode">
          {[['study','Study · no timer'],['timed','Timed · 6 minutes']].map(([id,label]) =>
            <button key={id} className={'button '+(mode === id ? 'primary' : 'secondary')} aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}
        </div><p className="fine">Answers and explanations appear after you finish. The timed clock continues when you leave.</p>
      </section>
      <div className="practice-grid">{PRACTICE_PACKS.map(pack => <article className="panel content-panel practice-card" key={pack.id}>
        <div className="eyebrow">{pack.questions.length} QUESTIONS</div><h2>{pack.title}</h2><p>{pack.focus}</p>
        {pack.source && <a className="fine" href={pack.source} target="_blank" rel="noreferrer">{pack.sourceLabel} ↗</a>}
        <button className="button primary" disabled={!!active} onClick={() => start(pack.id)}>Start practice</button>
      </article>)}</div>
      {!!store.history?.length && <section className="panel content-panel"><h2>Practice history</h2>
        {store.history.map(item => { const s = scorePractice(item); return <div className="practice-history" key={item.id}>
          <span><b>{getPracticePack(item.packId)?.title}</b> · {s.correct}/{s.total} · {new Date(item.finishedAt).toLocaleDateString()}</span>
          <button className="button secondary" onClick={() => { setResultId(item.id); setView('result'); }}>Review results</button>
        </div>; })}
      </section>}
    </>}
    {view === 'session' && active && question && <section className="panel content-panel practice-session">
      <div className="practice-meta"><span>{getPracticePack(active.packId)?.title} · Question {active.index + 1} of {active.questions.length}</span>
        {active.deadline && <span role="timer" aria-label="Time remaining">{remaining(active.deadline, time)}</span>}</div>
      <progress value={Object.keys(active.answers).length} max={active.questions.length} aria-label="Answered questions"/>
      <div className="eyebrow">{question.topic}</div><h2>{question.prompt}</h2>
      <fieldset className="practice-options"><legend>Choose one answer</legend>
        {question.options.map((option, index) => <label key={index} className={active.answers[question.id] === index ? 'chosen' : ''}>
          <input type="radio" name={question.id} checked={active.answers[question.id] === index}
            onChange={() => send({ type:'answer', questionId:question.id, answer:index })}/><span>{option}</span>
        </label>)}
      </fieldset>
      <div className="detail-actions">
        <button className="button secondary" disabled={active.index === 0} onClick={() => send({ type:'navigate', index:active.index - 1 })}>Previous</button>
        {active.index < active.questions.length - 1 && <button className="button primary" onClick={() => send({ type:'navigate', index:active.index + 1 })}>Next question</button>}
        <button className="button secondary" onClick={() => setConfirm('finish')}>Finish practice</button>
        <button className="button secondary" onClick={() => { setConfirm(''); setView('catalog'); }}>Return to packs</button>
      </div>
      {confirm === 'finish' && <div className="practice-confirm"><p>Submit now? Unanswered questions count as unanswered in your result.</p>
        <button className="button primary" onClick={finish}>Confirm finish</button> <button className="button secondary" onClick={() => setConfirm('')}>Keep practicing</button></div>}
    </section>}
    {view === 'result' && score && <section className="panel content-panel practice-results">
      <div className="eyebrow">PRACTICE RESULTS</div><h2>{getPracticePack(result.packId)?.title}</h2>
      <p><b>{score.correct} / {score.total} correct</b> · {score.answered} answered{result.reason === 'time' ? ' · Time expired' : ''}</p>
      <p className="fine">This score covers these questions only. It does not predict an employer’s decision.</p>
      {!!practiceRecommendations(score.rows).length && <section className="practice-confirm">
        <h3>Suggested hands-on practice</h3>
        {practiceRecommendations(score.rows).map(item => <div className="practice-history" key={item.taskId}>
          <span><b>{item.topic}</b> · {item.reason}</span>
          <button className="button secondary" onClick={() => { setLabReturn({ fromResult:true, taskId:item.taskId }); setView('lab'); }}>Practice {item.title}</button>
        </div>)}
      </section>}
      {score.rows.map((row, index) => <article className="practice-review" key={row.id}>
        <div className="eyebrow">{row.topic} · {row.answer === null ? 'Unanswered' : row.correctAnswer ? 'Correct' : 'Review'}</div>
        <h3>{index + 1}. {row.prompt}</h3>
        <p>Your answer · {row.answer === null ? 'No answer' : row.options[row.answer]}</p>
        <p>Suggested answer · {row.options[row.correct]}</p><p className="fine">{row.explanation}</p>
      </article>)}
      <button className="button primary" onClick={() => { setConfirm(''); setView('catalog'); }}>Back to practice packs</button>
    </section>}
  </div>;
}
