import React from 'react';
import { planEvidence } from './lib/plan-evidence.js';

export default function PlanEvidence({ jobs, profile, selected, basis }) {
  const examples = planEvidence(jobs, profile, selected, basis);
  return <section className="panel content-panel plan-evidence" aria-labelledby="plan-evidence-title">
    <div className="eyebrow">PLAN EXPLAINED</div>
    <h2 id="plan-evidence-title">Why this plan changes coverage</h2>
    <p className="muted">Inspect how hypothetical skills change source cues and local reviews on individual listings.</p>
    {!examples.length ? <p className="fine">No additional listing can be explained with the current plan. Try a different scope or budget, and check the coverage basis.</p> :
      <>
        {profile.isSample && <p className="notice">This example uses a sample profile.</p>}
        <div className="plan-evidence-list">{examples.map(({ job, cues, missing, url }) => {
          const already = cues.filter(skill => !missing.includes(skill));
          const seen = new Date(job.lastSeenAt || job.lastCheckedAt);
          return <article key={job.id} className="plan-evidence-item">
            <h3>{job.title} · {job.company}</h3>
            <p className="fine">{job.source || 'Source unknown'} · {job.location || 'Location unclear'}{!Number.isNaN(seen.getTime()) && <> · Observed <time dateTime={seen.toISOString()}>{seen.toLocaleDateString()}</time></>}</p>
            <dl>
              <div><dt>Existing cues covered</dt><dd>{already.length ? already.join(', ') : 'No detected cues covered'}</dd></div>
              <div><dt>Hypothetical additions</dt><dd>{missing.join(', ')}</dd></div>
              <div><dt>With hypothetical additions</dt><dd>{cues.length} of {cues.length} {basis === 'required' ? 'required cues' : 'mentions'} covered</dd></div>
            </dl>
            {cues.some(skill => job.listingReview?.labels[skill]) &&
              <p className="fine">Local review used for {cues.filter(skill => job.listingReview?.labels[skill]).join(', ')}.</p>}
            {url && <a href={url} target="_blank" rel="noreferrer" aria-label={'Open original listing for ' + job.title + ' at ' + job.company}>Open original listing ↗</a>}
          </article>;
        })}</div>
      </>}
    <p className="fine">Cues can be incomplete. Learning time and skills are assumptions. Verify the original listing and other qualifications before applying.</p>
  </section>;
}
