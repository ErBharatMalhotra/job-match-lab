import React, { useEffect, useRef, useState } from 'react';
import { EXECUTABLE_TASKS } from './lib/executable-practice.js';
import { practiceImpact, savePracticeImpact } from './lib/practice-impact.js';

export default function ExecutableLab({ store, setStore, onBack, onSimulate, initialLanguage, initialTaskId, backLabel }) {
  const [id, setId] = useState((EXECUTABLE_TASKS.find(task => task.id === initialTaskId) || EXECUTABLE_TASKS.find(task => task.language === initialLanguage) || EXECUTABLE_TASKS[0]).id);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [ready, setReady] = useState(false);
  const frame = useRef(null), pending = useRef(null), pendingTask = useRef(null), worker = useRef(null), timer = useRef(null);
  const task = EXECUTABLE_TASKS.find(item => item.id === id);
  const code = store.labDrafts?.[id] ?? task.starter;
  const stop = () => {
    clearTimeout(timer.current);
    worker.current?.terminate(); worker.current = null; pending.current = null;
  };
  useEffect(() => {
    const receive = event => {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== 'practice-result' || event.data.id !== pending.current) return;
      const impact = practiceImpact(pendingTask.current, event.data);
      stop(); setRunning(false); setResult(event.data);
      if (impact) setStore(old => savePracticeImpact(old, impact));
    };
    window.addEventListener('message', receive);
    return () => { window.removeEventListener('message', receive); stop(); };
  }, []);
  const run = () => {
    stop(); setResult(null); setRunning(true);
    const request = crypto.randomUUID();
    pending.current = request;
    pendingTask.current = id;
    const complete = data => {
      if (pending.current !== request) return;
      stop(); setRunning(false); setResult(data);
      const impact = practiceImpact(id, data);
      if (impact) setStore(old => savePracticeImpact(old, impact));
    };
    timer.current = setTimeout(() => complete({ error:'The runner timed out. Check for an infinite loop or complex query.' }), 10000);
    try {
      if (task.language === 'SQL') {
        const runner = new Worker(new URL('./sql-practice.worker.js', import.meta.url), { type:'module' });
        worker.current = runner;
        runner.onmessage = event => complete(event.data);
        runner.onerror = () => complete({ error:'The SQL runner could not start.' });
        runner.postMessage({ id, code });
      } else {
        if (!ready) { complete({ error:'The isolated runner is still loading. Try again shortly.' }); return; }
        frame.current.contentWindow.postMessage({ type:'run-practice', id:request, code, cases:task.cases }, '*');
      }
    } catch (error) { complete({ error:String(error.message || error) }); }
  };
  const select = next => { stop(); setRunning(false); setResult(null); setId(next); };
  return <>
    <iframe ref={frame} title="Isolated JavaScript practice runner" src="/practice-runner.html" sandbox="allow-scripts" hidden onLoad={() => setReady(true)}/>
    <div className="detail-actions"><button className="button secondary" onClick={onBack}>{backLabel || (initialLanguage ? 'Back to company path' : 'Back to practice packs')}</button></div>
    <section className="panel content-panel">
      <h2>Code & SQL lab</h2>
      <p>Run original exercises locally in your browser. JavaScript runs in an isolated, time-limited worker. SQL uses an in-browser SQLite database.</p>
      <label className="company-response">Exercise
        <select value={id} onChange={event => select(event.target.value)}>
          {['JavaScript','SQL'].map(language => <optgroup key={language} label={language}>
            {EXECUTABLE_TASKS.filter(item => item.language === language).map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </optgroup>)}
        </select>
      </label>
      <h3>{task.title}</h3><p>{task.prompt}</p>
      {task.schema && <><p className="fine">Schema · {task.schema}</p>
        <details><summary>Sample data</summary><pre className="lab-data">{task.setups[0]}</pre></details></>}
      {task.cases && <p className="fine">Example · {JSON.stringify(task.cases[0].args)} → {JSON.stringify(task.cases[0].expected)}</p>}
      <label className="company-response">Code editor
        <textarea className="lab-editor" value={code} spellCheck={false} maxLength={12000} rows={10}
          onChange={event => setStore(old => ({ ...old, labDrafts:{ ...old.labDrafts, [id]:event.target.value } }))}/>
      </label>
      <div className="detail-actions"><button className="button primary" disabled={running || (task.language === 'JavaScript' && !ready)} onClick={run}>
        {running ? 'Running…' : task.language === 'JavaScript' && !ready ? 'Loading runner…' : 'Run tests'}
      </button>
        <button className="button secondary" onClick={() => {
          stop(); setRunning(false); setResult(null);
          setStore(old => ({ ...old, labDrafts:{ ...old.labDrafts, [id]:task.starter } }));
        }}>Restore starter</button></div>
      {result && <div className="company-feedback" aria-live="polite">
        {result.error ? <p>{result.error}</p> : Array.isArray(result.results) ? <>
          <b>{result.results.filter(item => item.passed).length} / {result.results.length} checks passed</b>
          {result.results.map((item, index) => <p key={index}>Case {index + 1} · {item.passed ? 'Passed' : 'Review'}{item.actual !== undefined ? ' · Output ' + item.actual : ''}</p>)}
        </> : <p>Unexpected runner response.</p>}
      </div>}
      {onSimulate && practiceImpact(id, result) && <div className="detail-actions">
        <button className="button primary" onClick={() => onSimulate([task.language])}>Simulate {task.language} in jobs</button>
        <p className="fine">Passing these local checks shows practice progress only. Your profile stays unchanged.</p>
      </div>}
    </section>
  </>;
}
