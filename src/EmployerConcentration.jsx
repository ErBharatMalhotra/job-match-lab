import React, { useMemo } from 'react';
import { comparisonListings, employerConcentration } from './lib/employer-concentration.js';

export default function EmployerConcentration({ jobs, comparisons }) {
  const result = useMemo(() => employerConcentration(jobs), [jobs]);
  const alternatives = useMemo(() => Object.entries(comparisons).map(([key, comparison]) => ({
    key, result:employerConcentration(comparisonListings(jobs, comparison))
  })), [jobs, comparisons]);
  return <section className="plan-explanation" aria-label="Employer concentration">
    <h3>Employer concentration</h3>
    {result.total ? <>
      <p>{result.named} additional listings contain {result.employers.length} distinct employer names.</p>
      {result.assessable ? <p>Removing the largest named employer, <b>{result.employers[0].name}</b>,
        {' ' }leaves <b>{result.remainingNamed} of {result.named}</b> named listings.</p>
        : <p className="fine">At least two named employers are needed for a concentration comparison.</p>}
      {!!result.unknown && <p className="fine">{result.unknown} {result.unknown === 1 ? 'listing has' : 'listings have'} no usable employer name and {result.unknown === 1 ? 'is' : 'are'} excluded from the removal calculation.</p>}
      <details><summary>Inspect employer counts and alternatives</summary>
        <ul>{result.employers.slice(0, 10).map(row => <li key={row.name}>{row.name} · {row.listings.length} listings
          {row.listings.slice(0, 3).map(listing => <React.Fragment key={listing.id}> · {listing.url
            ? <a href={listing.url} target="_blank" rel="noreferrer">{listing.title} ↗</a> : listing.title}</React.Fragment>)}
        </li>)}</ul>
        {result.employers.length > 10 && <p className="fine">Showing the ten largest named groups.</p>}
        <h4>Other strategies</h4>
        {alternatives.map(({ key, result:other }) => <p key={key} className="fine">
          {key === 'frequency' ? 'Frequency first' : 'Cheapest first'} · {other.named} named listings across
          {' '}{other.employers.length} names · {other.unknown} unnamed
          {other.assessable && ' · ' + other.remainingNamed + ' remain after largest named employer removal'}
        </p>)}
      </details>
    </> : <p className="fine">No additional listings in this plan to assess.</p>}
    <p className="fine">Names come from listings. Agencies, subsidiaries and spelling variants may represent the same employer. This is a sensitivity check, not a prediction of hiring.</p>
  </section>;
}
