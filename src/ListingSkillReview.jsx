import React, { useState } from 'react';
import { SKILLS } from './lib/matching.js';
import { REVIEW_LABELS } from './lib/listing-skill-review.js';

export default function ListingSkillReview({ job, onChange, onReset }) {
  const [extra, setExtra] = useState('');
  const [open, setOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const review = job.listingReview || { originalSkills: job.skills || [],
    originalEvidence: job.skillEvidence || {}, labels: {}, stale: false };
  const skills = [...new Set([...review.originalSkills, ...Object.keys(review.labels)])];
  return <section className="detail-section" aria-label="Review skill signals">
    <h3>Review skill signals</h3>
    <p className="fine">Check the original listing before changing a signal. Your changes stay in this workspace and affect comparisons. Excluded skills are removed from comparisons.</p>
    {review.stale && <p role="status">The listing changed. Previous corrections are inactive until reviewed again.</p>}
    <button className="button secondary" aria-expanded={open} aria-controls="listing-signal-review-fields" onClick={() => setOpen(!open)}>
      {open ? 'Close signal review' : 'Review or correct signals'}
    </button>
    <div id="listing-signal-review-fields" hidden={!open}>
      {skills.map(skill => <label className="field-label" key={skill}>
        {skill} · source {review.originalEvidence[skill] || (review.originalSkills.includes(skill) ? 'mentioned' : 'not detected')}
        <select value={review.labels[skill] || ''} onChange={e => {
          const label = e.target.value || null;
          onChange(skill, label);
          setAnnouncement(label
            ? `${skill} marked ${label === 'exclude' ? 'excluded from' : label + ' in'} local comparisons.`
            : `${skill} now uses its original source signal.`);
        }}>
          <option value="">Use source signal</option>
          {REVIEW_LABELS.map(label => <option key={label} value={label}>My review · {label}</option>)}
        </select>
      </label>)}
      <label className="field-label">Add a skill found on the original listing
        <select value={extra} onChange={e => setExtra(e.target.value)}>
          <option value="">Choose skill</option>
          {SKILLS.filter(skill => !skills.includes(skill)).map(skill => <option key={skill}>{skill}</option>)}
        </select>
      </label>
      <button className="button secondary" disabled={!extra || skills.includes(extra)} onClick={() => {
        onChange(extra, 'mentioned');
        setAnnouncement(`Added ${extra} as a local mention.`);
        setExtra('');
      }}>Add as my mention</button>
      {(Object.keys(review.labels).length > 0 || review.stale) &&
        <button className="text-button" onClick={() => {
          onReset();
          setAnnouncement('Removed local corrections. Original source signals are active again.');
        }}>Remove my corrections</button>}
    </div>
    <p role="status" className="fine">{announcement || (Object.keys(review.labels).length ? 'Local corrections are active for this listing.' : '')}</p>
  </section>;
}
