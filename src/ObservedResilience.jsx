import React, { useState } from 'react';
import { optimizeObservedResilience } from './lib/observed-resilience.js';

export default function ObservedResilience({ jobs, profile, settings, now, candidates, selected, revisionKey, onUse }) {
  const [comparison, setComparison] = useState(null);
  const result = comparison?.key === revisionKey ? comparison.result : null;
  return <section className="plan-explanation" aria-label="Optimize observed continuity">
    <h3>Optimize observed continuity</h3>
    <p className="fine">Search the same candidate pool for the most newly covered primary listings that retain a comparable observation after any one provider is removed. Unverified observations are excluded from survival counts.</p>
    <button className="button secondary" onClick={() => setComparison({ key: revisionKey,
      result: optimizeObservedResilience(jobs, profile, { ...settings, now }, candidates.slice(0, 16), selected) })}>
      Compare continuity plan
    </button>
    {result && <div role="status">
      {result.available ? <>
        <p>Current plan · {result.currentCount} additional listings · {result.currentFloor ?? 'Unknown'} verified after the worst provider loss.</p>
        <p>Continuity plan · {result.count} additional listings · {result.floor} verified after the worst provider loss · {Number(result.hours.toFixed(10))}h.</p>
        <p className="fine">Skills · {result.skills.join(', ') || 'None'}. Current plan excludes {result.unverifiedCurrent} listings without verifiable observations. Search is limited to the top 16 candidates.</p>
        <button className="button secondary" disabled={[...selected].sort().join('|') === [...result.skills].sort().join('|')}
          onClick={() => onUse(result.skills)}>Use continuity plan</button>
      </> : <p>{result.reason}</p>}
    </div>}
    <p className="fine">This comparison changes hypothetical skills only. Matching titles may represent different requisitions, and providers may syndicate the same data.</p>
  </section>;
}
