import { locationStatus, simulationSkills, safeUrl } from './matching.js';
import { decisionScopeFilter } from './decision-scope.js';

// Hold the selected plan fixed. This measures the effect of local reviews on
// coverage, without claiming what a newly optimized source-only plan would do.
export function listingReviewImpact(jobs, profile, options = {}, selected = []) {
  const inScope = decisionScopeFilter(options);
  const expanded = new Set([...(profile.skills || []), ...selected]);
  const basis = options.basis === 'mentions' ? 'mentions' : 'required';
  const result = { reviewed: 0, sourceComparable: 0, localComparable: 0,
    sourceCovered: 0, localCovered: 0, changes: [] };
  for (const job of jobs) {
    if (!inScope(job) || locationStatus(job.location, profile.country) !== 'supported') continue;
    const review = job.listingReview;
    const hasReview = !!review && Object.keys(review.labels).length > 0;
    const source = hasReview ? { ...job, skills: review.originalSkills, skillEvidence: review.originalEvidence } : job;
    const sourceCues = simulationSkills(source, basis);
    const localCues = simulationSkills(job, basis);
    const sourceCovered = sourceCues.length > 0 && sourceCues.every(skill => expanded.has(skill));
    const localCovered = localCues.length > 0 && localCues.every(skill => expanded.has(skill));
    result.sourceComparable += Number(sourceCues.length > 0);
    result.localComparable += Number(localCues.length > 0);
    result.sourceCovered += Number(sourceCovered);
    result.localCovered += Number(localCovered);
    if (hasReview) {
      result.reviewed++;
      if (sourceCovered !== localCovered) result.changes.push({
        id: job.id, title: job.title, company: job.company, url: safeUrl(job.url),
        sourceCues, localCues, sourceCovered, localCovered
      });
    }
  }
  return result;
}
