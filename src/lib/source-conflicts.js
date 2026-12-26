// A possible cross-source match is not proof of the same requisition.
// Only explicit requirement labels disagree. Missing mentions are unknown.
const explicit = new Set(['required', 'preferred', 'optional']);

export function sourceConflicts(group, confirmed = []) {
  const observations = [group, ...(group?.alternates || [])].filter(Boolean);
  const bySkill = new Map();
  const sources = observations.map(job => {
    const evidence = job.sourceMetadataIncomplete ? {} : job.skillEvidence || {};
    const required = Object.entries(evidence).filter(([, label]) => label === 'required').map(([skill]) => skill);
    for (const [skill, label] of Object.entries(evidence)) {
      if (!explicit.has(label)) continue;
      if (!bySkill.has(skill)) bySkill.set(skill, []);
      bySkill.get(skill).push({ source:job.source, url:job.url, label,
        locallyReviewed: !!job.listingReview?.labels?.[skill] });
    }
    return { source:job.source, requiredCount:required.length,
      missingRequired:required.filter(skill => !confirmed.includes(skill)) };
  });
  const conflicts = [...bySkill].filter(([, signals]) => new Set(signals.map(s => s.label)).size > 1)
    .map(([skill, signals]) => ({ skill, confirmed:confirmed.includes(skill), signals }))
    .sort((a, b) => a.skill.localeCompare(b.skill));
  return { sources, conflicts };
}
