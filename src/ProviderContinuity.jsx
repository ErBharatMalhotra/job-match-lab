import React, { useMemo } from 'react';
import { providerContinuity } from './lib/provider-continuity.js';

export default function ProviderContinuity({ jobs, profile, selected, basis, now }) {
  const result = useMemo(() => providerContinuity(jobs, profile, selected, basis, now),
    [jobs, profile, selected, basis, now]);
  return <section className="plan-explanation" aria-label="Observed provider continuity">
    <h3>Observed provider continuity</h3>
    {result.rows.length ? <>
      <p><b>{result.withAlternates}</b> of {result.rows.length} verified plan listings have a comparable observation from another provider.</p>
      <p>After the largest single-provider loss, {result.worstRemaining} of these listings retain a comparable observation.</p>
      <details><summary>Inspect continuity evidence</summary>
        <ul>{result.sources.map(row => <li key={row.source}>{row.source} removed · {row.remaining} listings remain</li>)}</ul>
        {result.rows.filter(row => row.alternatives.length).slice(0, 5).map(row => <p key={row.id}>
          {row.title} · {row.company} · <a href={row.url} target="_blank" rel="noreferrer">{row.primary}</a>
          {row.alternatives.map(alt => <React.Fragment key={alt.source}> · <a href={alt.url} target="_blank" rel="noreferrer">{alt.source}</a></React.Fragment>)}
        </p>)}
        {result.withAlternates > 5 && <p className="fine">Showing five examples.</p>}
      </details>
    </> : <p className="fine">No plan listings have enough current evidence to assess continuity.</p>}
    {!!result.unverified && <p className="fine">{result.unverified} plan listings lack verifiable source evidence and are excluded.</p>}
    <p className="fine">Each observation needs recent, location-supported skill cues covered by this plan. Matching titles may refer to different requisitions. Verify each link; providers may syndicate the same data.</p>
  </section>;
}
