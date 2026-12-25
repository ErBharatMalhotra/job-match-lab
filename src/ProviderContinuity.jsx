import React, { useMemo } from 'react';
import { providerContinuity } from './lib/provider-continuity.js';

export default function ProviderContinuity({ jobs, profile, selected, basis, now, field, query }) {
  const result = useMemo(() => providerContinuity(jobs, profile, selected, basis, now, { field, query }),
    [jobs, profile, selected, basis, now, field, query]);
  return <section className="plan-explanation" aria-label="Observed provider continuity">
    <h3>Observed provider continuity</h3>
    {result.rows.length ? <>
      <p><b>{result.withAlternates}</b> of {result.rows.length} verified plan listings have a comparable observation from another provider. This excludes unverified listings from the {jobs.length} additional listings in the plan.</p>
      <p>After the largest single-provider loss, {result.worstRemaining} of these listings retain a comparable observation.</p>
      <details><summary>Inspect continuity evidence</summary>
        <ul>{result.sources.map(row => <li key={row.source}>{row.source} removed · {row.remaining} listings remain</li>)}</ul>
        {result.rows.filter(row => row.alternatives.length).slice(0, 5).map(row => <p key={row.id}>
          {row.title} · {row.company} · <a aria-label={row.primary + ' · ' + row.title + ' · ' + row.company} href={row.url} target="_blank" rel="noreferrer">{row.primary}</a>
          {row.alternatives.map(alt => <React.Fragment key={alt.source}> · <a aria-label={alt.source + ' · ' + row.title + ' · ' + row.company} href={alt.url} target="_blank" rel="noreferrer">{alt.source}</a></React.Fragment>)}
        </p>)}
        {result.withAlternates > 5 && <p className="fine">Showing five examples.</p>}
      </details>
    </> : <p className="fine">No plan listings have enough current evidence to assess continuity.</p>}
    {!!result.unverified && <p className="fine">{result.unverified} plan listings lack verifiable source evidence and are excluded.</p>}
    <p className="fine">Each observation needs a recent successful sighting, matching scope and location-supported cues covered by this plan. An alternate may already have been covered before learning. The planner optimizes primary-provider counts, while this panel checks matching observations. Matching titles may refer to different requisitions. Verify each link; providers may syndicate the same data.</p>
  </section>;
}
