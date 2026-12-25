import React from 'react';
import { safeUrl } from './lib/matching.js';

export default function ApplicationListingReview({ entry, review, onAdopt }) {
  const url = safeUrl(review.current?.url || entry.job?.url);
  return <details className="activity-details" data-queue-section="listing"><summary>Review listing update</summary>
    <section className="application-activity" aria-label="Saved listing comparison">
      {review.state === 'unmatched' && <p className="fine">This provider listing is not in the current index. Its vacancy status is unknown.</p>}
      {review.state === 'unverified' && <p className="fine">A recent observation is unavailable. Check the original listing before acting. Vacancy status is unknown.</p>}
      {review.state === 'unchanged' && <p className="fine">No changes to comparable indexed fields were detected.</p>}
      {review.state === 'changed' && <>
        <p>Compare your saved snapshot with the latest observed provider listing.</p>
        <ul>{review.fields.map(field => <li key={field.key}>{field.key} · {field.before} → {field.after}</li>)}
          {!!review.added.length && <li>Added skill mentions · {review.added.join(', ')}</li>}
          {!!review.removed.length && <li>Removed skill mentions · {review.removed.join(', ')}</li>}
          {review.changedCues.map(row => <li key={row.skill}>{row.skill} cue · {row.before} → {row.after}</li>)}
          {review.descriptionChanged && <li>Description fingerprint changed. Read the source for the full text.</li>}
        </ul>
        <button className="button secondary" disabled={!url} onClick={onAdopt}>Save reviewed listing snapshot</button>
      </>}
      {url && <p><a href={url} target="_blank" rel="noreferrer">{review.current ? 'Open current provider listing' : 'Open saved provider link'}</a></p>}
      {!review.descriptionComparable && ['changed','unchanged'].includes(review.state) &&
        <p className="fine">A description fingerprint is unavailable for one or both snapshots.</p>}
      <p className="fine">Feed absence does not establish closure. Saving a snapshot preserves application status and notes.</p>
    </section>
  </details>;
}
