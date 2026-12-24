import React, { useMemo } from 'react';
import { listingReviewImpact } from './lib/listing-review-impact.js';

export default function ListingReviewImpact({ jobs, profile, settings, selected, now }) {
  const { field, query, basis } = settings;
  const impact = useMemo(() => listingReviewImpact(jobs, profile, { field, query, basis, now }, selected),
    [jobs, profile, field, query, basis, now, selected]);
  if (!impact.reviewed) return null;
  return <section className="panel content-panel" aria-labelledby="review-impact-title">
    <h2 id="review-impact-title">Effect of your listing reviews</h2>
    <p className="muted">Compare source cues with your local corrections using the same confirmed and selected hypothetical skills.</p>
    <p>Source only · <b>{impact.sourceCovered} of {impact.sourceComparable}</b> comparable listings covered</p>
    <p>With local reviews · <b>{impact.localCovered} of {impact.localComparable}</b> comparable listings covered</p>
    <p className="fine">{impact.reviewed} reviewed listings in this scope. The selected plan stays fixed in this comparison. The source-only plan is not re-optimized.</p>
    {impact.changes.length ? <details className="plan-explanation">
      <summary>Inspect {impact.changes.length} coverage {impact.changes.length === 1 ? 'change' : 'changes'}</summary>
      {impact.changes.slice(0, 10).map(change => <article key={change.id} className="plan-evidence-item">
        <h3>{change.title} · {change.company}</h3>
        <p className="fine">Source · {change.sourceCovered ? 'covered' : 'not covered'} · {change.sourceCues.join(', ') || 'No comparable cues'}</p>
        <p className="fine">Local review · {change.localCovered ? 'covered' : 'not covered'} · {change.localCues.join(', ') || 'No comparable cues'}</p>
        {change.url && <a href={change.url} target="_blank" rel="noreferrer">Open original listing</a>}
      </article>)}
      {impact.changes.length > 10 && <p className="fine">Showing 10 of {impact.changes.length} changes.</p>}
    </details> : <p className="fine">Local reviews do not change coverage for this selected plan.</p>}
  </section>;
}
