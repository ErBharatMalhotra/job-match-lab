import React, { useEffect, useRef, useState } from 'react';

export default function ObservedResilience({ jobs, profile, settings, now, candidates, selected, revisionKey, onUse }) {
  const [comparison, setComparison] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const worker = useRef(null);
  const timer = useRef(null);
  const generation = useRef(0);
  const startButton = useRef(null);
  const result = comparison?.key === revisionKey ? comparison.result : null;

  const stop = () => {
    generation.current++;
    clearTimeout(timer.current);
    worker.current?.terminate();
    worker.current = null;
  };
  useEffect(() => {
    stop();
    setComparison(null);
    setBusy(false);
    setError('');
    return stop;
  }, [revisionKey]);

  const run = () => {
    stop();
    const current = generation.current;
    const finish = () => { stop(); setBusy(false); };
    setComparison(null);
    setError('');
    setBusy(true);
    try {
      worker.current = new Worker(new URL('./workers/continuity-worker.js', import.meta.url), { type: 'module' });
      worker.current.onmessage = ({ data }) => {
        if (current !== generation.current) return;
        if (data.error) setError(data.error);
        else setComparison({ key: revisionKey, result: data.result });
        finish();
      };
      worker.current.onerror = () => {
        if (current !== generation.current) return;
        setError('The continuity search could not finish. Your current plan is unchanged.');
        finish();
      };
      timer.current = setTimeout(() => {
        if (current !== generation.current) return;
        setError('The continuity search timed out. Your current plan is unchanged.');
        finish();
      }, 15000);
      worker.current.postMessage({ jobs, profile: { country: profile.country, skills: profile.skills },
        options: { ...settings, now }, candidates: candidates.slice(0, 16), selected });
    } catch {
      setError('The continuity search could not start. Your current plan is unchanged.');
      finish();
    }
  };

  return <section className="plan-explanation" aria-label="Optimize observed continuity">
    <h3>Optimize observed continuity</h3>
    <p className="fine">Search the same candidate pool for the most newly covered primary listings that retain a comparable observation after any one provider is removed. Unverified observations are excluded from survival counts.</p>
    <button ref={startButton} className="button secondary" disabled={busy} onClick={run}>
      Compare continuity plan
    </button>
    {busy && <button className="button secondary" onClick={() => {
      stop(); setBusy(false); setError('Continuity search cancelled. Your current plan is unchanged.');
      requestAnimationFrame(() => startButton.current?.focus());
    }}>Cancel continuity search</button>}
    <div role="status" aria-atomic="true">
      {busy && 'Searching continuity combinations…'}
      {error}
      {result && (result.available ? <>
        <p>Current plan · {result.currentCount} additional listings · {result.currentFloor ?? 'Unknown'} verified after the worst provider loss.</p>
        <p>Continuity plan · {result.count} additional listings · {result.floor} verified after the worst provider loss · {Number(result.hours.toFixed(10))}h.</p>
        <p className="fine">Skills · {result.skills.join(', ') || 'None'}. Current plan excludes {result.unverifiedCurrent} listings without verifiable observations. Search is limited to the top 16 candidates.</p>
      </> : <p>{result.reason}</p>)}
    </div>
    {result?.available && <button className="button secondary" disabled={[...selected].sort().join('|') === [...result.skills].sort().join('|')}
      onClick={() => onUse(result.skills)}>Use continuity plan</button>}
    <p className="fine">This comparison changes hypothetical skills only. Matching titles may represent different requisitions, and providers may syndicate the same data.</p>
  </section>;
}
