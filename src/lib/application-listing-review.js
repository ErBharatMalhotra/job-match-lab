import { postingFreshness } from './freshness.js';
import { safeUrl } from './matching.js';
import { applyListingReview } from './listing-skill-review.js';

const skillSet = job => new Set(Array.isArray(job?.skills) ? job.skills.filter(s => typeof s === 'string') : []);
const cue = (job, skill) => job?.skillEvidence?.[skill] || 'mentioned';

// Match the saved provider observation, never a similarly titled role.
export function reviewApplicationListing(entry, byId, now, indexAvailable = true) {
  const saved = entry?.job;
  if (!saved?.source) return { state:'unmatched' };
  const current = byId.get(saved.selectedSourceId || saved.id);
  if (!current || current.source !== saved.source) return { state:'unmatched' };
  const freshness = postingFreshness(current, now);
  if (!indexAvailable || freshness !== 'recent') return { state:'unverified', freshness, current };
  // Compare provider cues with provider cues. Local corrections are not feed changes.
  const sourceSnapshot = saved.listingReview ? { ...saved, skills:saved.listingReview.originalSkills,
    skillEvidence:saved.listingReview.originalEvidence } : saved;
  const before = skillSet(sourceSnapshot), after = skillSet(current);
  const fields = ['title', 'company', 'location', 'url'].filter(key => saved[key] !== current[key])
    .map(key => ({ key, before:saved[key] || 'Unknown', after:current[key] || 'Unknown' }));
  const added = [...after].filter(skill => !before.has(skill));
  const removed = [...before].filter(skill => !after.has(skill));
  const changedCues = [...before].filter(skill => after.has(skill) && cue(sourceSnapshot, skill) !== cue(current, skill))
    .map(skill => ({ skill, before:cue(sourceSnapshot, skill), after:cue(current, skill) }));
  const descriptionChanged = !!saved.descriptionHash && !!current.descriptionHash && saved.descriptionHash !== current.descriptionHash;
  const changed = fields.length || added.length || removed.length || changedCues.length || descriptionChanged;
  return { state:changed ? 'changed' : 'unchanged', current, fields, added, removed, changedCues,
    descriptionChanged, descriptionComparable:!!saved.descriptionHash && !!current.descriptionHash };
}

export function adoptApplicationListing(entry, byId, now, indexAvailable = true, localReviews = {}) {
  const review = reviewApplicationListing(entry, byId, now, indexAvailable);
  if (review.state !== 'changed' || !safeUrl(review.current.url)) return entry;
  const job = { ...applyListingReview(review.current, localReviews), id:entry.job.id, selectedSourceId:review.current.id,
    alternates:entry.job.alternates || [] };
  const changes = [
    ...review.fields.map(field => field.key + ' changed'),
    ...review.added.map(skill => '+' + skill), ...review.removed.map(skill => '−' + skill),
    ...review.changedCues.map(row => row.skill + ' ' + row.before + ' → ' + row.after),
    ...(review.descriptionChanged ? ['description fingerprint changed'] : [])
  ];
  const event = { id:globalThis.crypto?.randomUUID?.() || String(now) + '-' + Math.random(),
    type:'listing', text:('Reviewed listing changes · ' + changes.join(' · ')).slice(0, 1000), at:new Date(now).toISOString() };
  return { ...entry, job, activity:[...(entry.activity || []), event] };
}
