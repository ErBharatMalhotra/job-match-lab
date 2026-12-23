import React, { useEffect, useRef, useState } from 'react';
import { safeUrl } from './lib/matching.js';

export default function RefinedPlan({ jobs, profile, settings, now, dataKey, active, onUse }) {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const current = result?.dataKey === dataKey ? result.value : null;
  const isActive = !!current && Array.isArray(active) &&
    [...active].sort().join('|') === [...current.selected].sort().join('|');
  const worker = useRef(null);
  const timer = useRef(null);
  const startButton = useRef(null);
  const generation = useRef(0);
  useEffect(() => {
    generation.current++;
    clearTimeout(timer.current); worker.current?.terminate(); worker.current = null;
    setResult(null); setError(''); setBusy(false);
    return () => { generation.current++; clearTimeout(timer.current); worker.current?.terminate(); worker.current = null; };
  }, [dataKey]);
  const finish = () => {
    clearTimeout(timer.current); worker.current?.terminate(); worker.current = null; setBusy(false);
  };
  const run = () => {
    const runGeneration = generation.current;
    setBusy(true); setError(''); setResult(null);
    try {
      worker.current = new Worker(new URL('./workers/refine-worker.js', import.meta.url), { type: 'module' });
      worker.current.onmessage = ({ data }) => {
        if (runGeneration !== generation.current) return;
        if (data.error) setError(data.error); else setResult({ dataKey, value: data.result });
        finish();
      };
      worker.current.onerror = () => { if (runGeneration === generation.current) { setError('The broader search could not finish. Your original plan is unchanged.'); finish(); } };
      timer.current = setTimeout(() => { setError('The broader search timed out. Your original plan is unchanged.'); finish(); }, 15000);
      worker.current.postMessage({ jobs, profile: { country: profile.country, skills: profile.skills },
        options: { ...settings, now } });
    } catch {
      setError('The broader search could not start. Your original plan is unchanged.'); finish();
    }
  };
  return <section className="panel content-panel" aria-labelledby="refine-title">
    <h2 id="refine-title">Search beyond the top 16 skills</h2>
    <p className="muted">Check combinations across all detected missing skills. This bounded search keeps the current plan as its starting comparison.</p>
    <button ref={startButton} className="button secondary" disabled={busy} onClick={run}>Run broader search</button>
    {busy && <button className="button secondary" onClick={() => {
      finish(); requestAnimationFrame(() => startButton.current?.focus());
    }}>Cancel search</button>}
    <div role="status" aria-atomic="true">{busy && 'Searching combinations…'}{error}{current && <>
      <p>{current.newly.length} additional listings in {current.hours} estimated hours. The original plan covers {current.baselineCount} in {current.baselineHours} hours.</p>
      <p className="fine">Skills · {current.selected.join(', ') || 'None'}</p>
      {current.goal === 'resilient' && <p className="fine">{current.remainingWithoutLargest} remain after removing the largest provider, compared with {current.baselineRemainingWithoutLargest} in the original plan.</p>}
      <p className="fine">{current.complete ? 'All useful combinations were explored.' :
        `Search stopped at its limits. Total coverage is at most ${current.upperBound} additional listings.`} Checked {current.visited} search states.</p>
    </>}</div>
    {current && <button className="button primary" disabled={isActive} onClick={() => onUse(current.selected)}>
      {isActive ? 'Broader plan selected' : 'Use this plan in the dashboard'}</button>}
    {current && !!current.newly.length && <details><summary>Inspect covered listings</summary>
      <ul>{current.newly.slice(0, 10).map(job => <li key={job.id}><a href={safeUrl(job.url)} target="_blank" rel="noreferrer">{job.title} · {job.company}</a></li>)}</ul>
      {current.newly.length > 10 && <p className="fine">Showing the first 10 listings.</p>}
    </details>}
    <p className="fine">Hypothetical skill coverage only. Verify requirements and location on the original listings.</p>
  </section>;
}
