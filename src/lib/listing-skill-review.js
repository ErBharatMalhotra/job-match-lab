import { SKILLS } from './matching.js';

export const REVIEW_LABELS = ['required', 'preferred', 'optional', 'mentioned', 'exclude'];

// Reviews apply only to the observed version of the primary listing. A changed
// description or extracted cue set requires a fresh review.
export function listingReviewFingerprint(job) {
  return JSON.stringify([job.id, job.url, job.title, job.company, job.source, job.location, job.descriptionHash || null,
    [...new Set(job.skills || [])].sort(),
    Object.entries(job.skillEvidence || {}).sort(([a], [b]) => a.localeCompare(b))]);
}

export function validListingReviews(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([id, review]) =>
    id.length > 0 && id.length <= 500 && !['__proto__', 'constructor', 'prototype'].includes(id) &&
    review && typeof review === 'object' && typeof review.fingerprint === 'string' &&
    review.fingerprint.length <= 20000 && review.labels && typeof review.labels === 'object' &&
    !Array.isArray(review.labels) && Object.entries(review.labels).every(([skill, label]) =>
      SKILLS.includes(skill) && REVIEW_LABELS.includes(label)));
}

export function applyListingReview(job, reviews = {}) {
  const review = Object.hasOwn(reviews, job.id) ? reviews[job.id] : null;
  if (!review) return job;
  const fingerprint = listingReviewFingerprint(job);
  const current = !!review && review.fingerprint === fingerprint && validListingReviews({ [job.id]: review });
  const originalSkills = [...(job.skills || [])];
  const originalEvidence = { ...(job.skillEvidence || {}) };
  const labels = current ? review.labels : {};
  const skills = new Set(originalSkills);
  const skillEvidence = { ...originalEvidence };
  for (const [skill, label] of Object.entries(labels)) {
    if (label === 'exclude') { skills.delete(skill); delete skillEvidence[skill]; }
    else { skills.add(skill); skillEvidence[skill] = label; }
  }
  return { ...job, skills: [...skills], skillEvidence,
    listingReview: { fingerprint, stale: !!review && !current, labels, originalSkills, originalEvidence } };
}

export function updateListingReview(reviews, job, skill, label) {
  if (!SKILLS.includes(skill) || (label !== null && !REVIEW_LABELS.includes(label))) return reviews;
  const fingerprint = listingReviewFingerprint(job);
  const old = Object.hasOwn(reviews, job.id) && reviews[job.id].fingerprint === fingerprint
    ? reviews[job.id].labels : {};
  const labels = { ...old };
  if (label === null) delete labels[skill]; else labels[skill] = label;
  const next = { ...reviews };
  if (Object.keys(labels).length) next[job.id] = { fingerprint, labels };
  else delete next[job.id];
  return next;
}
