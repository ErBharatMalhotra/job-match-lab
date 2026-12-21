import { locationStatus, simulationSkills } from './matching.js';
import { postingFreshness } from './freshness.js';

// A review guide based on visible cues. It never establishes eligibility.
export function reviewOpportunity(job = {}, profile = {}, now = Date.now()) {
  const freshness = postingFreshness(job, now);
  const location = locationStatus(job.location, profile.country);
  const required = simulationSkills(job, 'required');
  const known = new Set(Array.isArray(profile.skills) ? profile.skills : []);
  const hasProfile = !profile.isSample && Boolean(profile.country) && Array.isArray(profile.skills);
  const matched = hasProfile ? required.filter(skill => known.has(skill)) : [];
  const missing = hasProfile ? required.filter(skill => !known.has(skill)) : [];
  const preferred = (Array.isArray(job.skills) ? job.skills : []).filter(skill => job.skillEvidence?.[skill] === 'preferred');
  let status, nextStep;
  if (freshness !== 'recent') {
    status = 'verify_listing'; nextStep = 'Check the original listing for current availability and requirements.';
  } else if (!hasProfile) {
    status = 'set_profile'; nextStep = 'Replace the sample profile with your country and confirmed skills.';
  } else if (location === 'restricted') {
    status = 'location_restricted'; nextStep = 'Check the source location rules before investing time in an application.';
  } else if (location !== 'supported') {
    status = 'check_location'; nextStep = 'Confirm the country and time-zone requirements with the employer.';
  } else if (!required.length) {
    status = 'review_requirements'; nextStep = 'Read the original requirements. No explicit required skills were detected.';
  } else if (missing.length) {
    status = 'verify_or_learn'; nextStep = 'Verify whether these skills are mandatory. Confirm existing skills or consider learning them.';
  } else {
    status = 'review_to_apply'; nextStep = 'Review experience, credentials and work authorization on the source before applying.';
  }
  return { status, nextStep, freshness, location, required, matched, missing, preferred, hasProfile };
}

export const REVIEW_LABELS = {
  verify_listing: 'Verify listing freshness', set_profile: 'Set your profile',
  location_restricted: 'Review location restrictions', check_location: 'Check location',
  review_requirements: 'Review requirements', verify_or_learn: 'Verify gaps or learn',
  review_to_apply: 'Review to apply'
};
