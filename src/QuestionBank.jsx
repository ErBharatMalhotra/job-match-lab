import React, { useEffect, useState } from 'react';
import { BANK_CATEGORIES, QUESTION_BANK } from './lib/question-bank.js';
import { bankQuestion, compatibleBankSession, createBankSession, finishBankSession, scoreBankSession } from './lib/bank-session.js';

const PAGE = 15;
const difficulties = ['Foundation','Intermediate','Advanced','Reflection'];
function clock(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
export default function QuestionBank({ store, setStore, onBack, onLab }) {
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(10);
  const [timed, setTimed] = useState(false);
  const [view, setView] = useState('browse');
  const [reviewId, setReviewId] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [now, setNow] = useState(Date.now);
  const session = store.bankSession;
  const compatible = !session || compatibleBankSession(session);
  const finish = () => {
    setStore(old => finishBankSession(old, Date.now()));
    setReviewId(''); setConfirm(false); setView('review');
  };
  useEffect(() => {
    if (!session?.deadline) return;
    const tick = () => {
      const time = Date.now(); setNow(time);
      if (time >= session.deadline) {
        setStore(old => finishBankSession(old, time));
        setReviewId(''); setConfirm(false); setView('review');
      }
    };
    tick(); const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [session?.deadline, setStore]);
  const update = action => setStore(old => {
    if (!old.bankSession) return old;
    if (old.bankSession.deadline && Date.now() >= old.bankSession.deadline) return finishBankSession(old);
    return { ...old, bankSession:{ ...old.bankSession, ...action(old.bankSession) } };
  });
  const matching = QUESTION_BANK.filter(q => (!category || q.category === category)
    && (!difficulty || q.difficulty === difficulty)
    && (!search.trim() || (q.prompt + ' ' + (q.title || '') + ' ' + (q.company || '')).toLowerCase().includes(search.trim().toLowerCase())));
  const eligible = matching.filter(q => q.type !== 'executable');
  const start = items => {
    if (!items.length || session) return;
    const attempt = createBankSession(items, timed, Date.now());
    setStore(old => old.bankSession ? old : { ...old, bankSession:attempt });
    setNow(Date.now()); setConfirm(false); setView('session');
  };
  const mock = () => {
    // Shuffle the filtered selection, including the current search.
    const pool = [...eligible];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    start(pool.slice(0, count));
  };
  const item = session?.items[session.index];
  const question = item && bankQuestion(item.id);
  const reviewed = reviewId ? store.bankHistory?.find(s => s.id === reviewId) : store.bankHistory?.[0];
  const score = reviewed && scoreBankSession(reviewed);
  const resetPage = setter => event => { setter(event.target.value); setPage(0); };
  return <div className="question-bank">
    <div className="detail-actions"><button className="button secondary" onClick={onBack}>Back to practice packs</button>
      {view !== 'browse' && <button className="button secondary" onClick={() => { setView('browse'); setConfirm(false); }}>Browse bank</button>}</div>
    <section className="panel content-panel">
      <div className="eyebrow">PRACTICE LIBRARY</div><h2>Question bank</h2>
      <p>1,450 original practice variants across seven categories. Related questions share templates and techniques. Company cases are independent practice.</p>
      {view === 'browse' && <>
        <div className="sim-grid">
          <label className="field-label">Category<select value={category} onChange={resetPage(setCategory)}>
            <option value="">All categories</option>{BANK_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
          <label className="field-label">Difficulty<select value={difficulty} onChange={resetPage(setDifficulty)}>
            <option value="">All levels</option>{difficulties.map(d => <option key={d}>{d}</option>)}</select></label>
          <label className="field-label">Search questions<input value={search} onChange={resetPage(setSearch)} placeholder="Search topics or companies"/></label>
        </div>
        <p role="status">{matching.length} matching exercises</p>
      {session && !compatible && <p className="notice" role="alert">This saved session contains questions that changed or are no longer available. Discard it to start a new mock.</p>}
        {session ? <div className="detail-actions">
          <button className="button primary" disabled={!compatible} onClick={() => setView('session')}>Resume bank session</button>
          <button className="button secondary" onClick={() => setConfirm(true)}>Discard session</button>
          {confirm && <button className="button secondary" onClick={() => {
            setStore(old => ({ ...old, bankSession:null })); setConfirm(false);
          }}>Confirm discard</button>}
        </div> : <div className="bank-controls">
          <label className="field-label">Mock length<select value={count} onChange={e => setCount(Number(e.target.value))}>
            {[5,10,20].map(n => <option key={n} value={n}>{n} questions</option>)}</select></label>
          <label><input type="checkbox" checked={timed} onChange={e => setTimed(e.target.checked)}/> Timed · 1 minute per question</label>
          <button className="button primary" disabled={!eligible.length} onClick={mock}>Start randomized mock</button>
          <p className="fine">Mocks include choice, written and reflection prompts. Coding and SQL open in the lab.</p>
        </div>}
        <div className="bank-list">{matching.slice(page * PAGE, (page + 1) * PAGE).map(q =>
          <article className="practice-history" key={q.id}>
            <div><div className="eyebrow">{q.category} · {q.difficulty}</div><p>{q.title || q.prompt}</p></div>
            <button className="button secondary" disabled={!!session && q.type !== 'executable'} onClick={() =>
              q.type === 'executable' ? onLab(q.taskId) : start([q])}>{q.type === 'executable' ? 'Open lab' : 'Practice'}</button>
          </article>)}</div>
        <div className="detail-actions">
          <button className="button secondary" disabled={!page} onClick={() => setPage(p => p - 1)}>Previous page</button>
          <span>Page {page + 1} of {Math.max(1, Math.ceil(matching.length / PAGE))}</span>
          <button className="button secondary" disabled={(page + 1) * PAGE >= matching.length} onClick={() => setPage(p => p + 1)}>Next page</button>
        </div>
        {!!store.bankHistory?.length && <><h3>Recent sessions</h3>{store.bankHistory.map(s =>
          <div className="practice-history" key={s.id}><span>{s.items.length} exercises · {new Date(s.finishedAt).toLocaleDateString()}</span>
            <button className="button secondary" onClick={() => { setReviewId(s.id); setView('review'); }}>Review session</button></div>)}</>}
      </>}
      {view === 'session' && session && !compatible && <p className="notice" role="alert">This session changed. Return to Browse bank to discard it.</p>}
      {view === 'session' && session && compatible && question && <div className="practice-session">
        <div className="practice-meta"><span>{question.category} · Question {session.index + 1} of {session.items.length}</span>
          {session.deadline && <span role="timer">{clock(session.deadline - now)}</span>}</div>
        <progress value={Object.keys(session.answers).length} max={session.items.length} aria-label="Answered exercises"/>
        <h3>{question.prompt}</h3>
        {question.options ? <fieldset className="practice-options"><legend>{question.type === 'preference' ? 'Choose your preference' : 'Choose one answer'}</legend>
          {item.order.map(index => <label key={index} className={session.answers[item.id] === index ? 'chosen' : ''}>
            <input type="radio" name={item.id} checked={session.answers[item.id] === index}
              onChange={() => update(s => ({ answers:{ ...s.answers, [item.id]:index } }))}/>{question.options[index]}</label>)}
        </fieldset> : <label className="field-label">Your response<textarea rows="7" maxLength={4000} value={session.answers[item.id] || ''}
          onChange={e => update(s => ({ answers:{ ...s.answers, [item.id]:e.target.value } }))}/></label>}
        <div className="detail-actions">
          <button className="button secondary" disabled={!session.index} onClick={() => update(s => ({ index:s.index - 1 }))}>Previous</button>
          {session.index < session.items.length - 1 && <button className="button primary" onClick={() => update(s => ({ index:s.index + 1 }))}>Next question</button>}
          <button className="button secondary" onClick={() => setConfirm(true)}>Finish session</button>
        </div>
        {confirm && <div className="practice-confirm"><p>Finish and view explanations?</p>
          <button className="button primary" onClick={finish}>Confirm finish</button> <button className="button secondary" onClick={() => setConfirm(false)}>Continue</button></div>}
      </div>}
      {view === 'review' && score && <div className="practice-results">
        <h3>Session review</h3><p>{score.correct} / {score.total} objective questions correct{reviewed.expired ? ' · Time expired' : ''}</p>
        <p className="fine">Written responses and preferences are for self-review and do not receive a score.</p>
        {score.rows.map(({ question:q, answer, correct }, i) => <article className="practice-review" key={q.id}>
          <div className="eyebrow">{q.category} · {correct === null ? 'Self-review' : correct ? 'Correct' : 'Review'}</div>
          <h3>{i + 1}. {q.prompt}</h3>
          <p>Your response · {q.options ? (q.options[answer] || 'No answer') : (answer || 'No response')}</p>
          {q.type === 'choice' && <p>Suggested answer · {q.options[q.correct]}</p>}
          {q.rubric && <ul>{q.rubric.map(r => <li key={r}>{r}</li>)}</ul>}
          {q.explanation && <p className="fine">{q.explanation}</p>}
        </article>)}
      </div>}
    </section>
  </div>;
}
