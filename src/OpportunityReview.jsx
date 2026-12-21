import React from 'react';
import { reviewOpportunity, REVIEW_LABELS } from './lib/opportunity-review.js';

export default function OpportunityReview({ job, profile, now, compact = false, onEdit }) {
  const review = reviewOpportunity(job, profile, now);
  const content = <>
    <p>{review.nextStep}</p>
    {review.required.length > 0 && <p className="fine">Detected required cues · {review.required.join(', ')}</p>}
    {!!review.matched.length && <p className="fine">In your profile · {review.matched.join(', ')}</p>}
    {!!review.missing.length && <p className="fine">Not confirmed in your profile · {review.missing.join(', ')}</p>}
    {!!review.preferred.length && <p className="fine">Preferred cues · {review.preferred.join(', ')}</p>}
    <p className="fine">Cues can be incomplete. Check the original listing for experience, credentials and authorization.</p>
    {!review.hasProfile && onEdit && <button className="text-button" onClick={onEdit}>Edit profile</button>}
  </>;
  if (compact) return <div className="opportunity-review compact-review">
    <p className="review-label">{REVIEW_LABELS[review.status]}</p>
    <details><summary>Why this decision</summary>{content}</details>
  </div>;
  return <section className="detail-section opportunity-review" aria-label="Opportunity decision guide">
    <h3>Decision guide</h3><p className="review-label">{REVIEW_LABELS[review.status]}</p>{content}
  </section>;
}
