// A possible cross-source match is not proof of the same requisition.
// Only explicit requirement labels disagree. Missing mentions are unknown.
const explicit = new Set(['required', 'preferred', 'optional']);

export function sourceConflicts(group, confirmed = []) {
  const candidates = [group, ...(group?.alternates || [])].filter(Boolean);
  const counts = new Map();
  for (const job of candidates) counts.set(job.source, (counts.get(job.source) || 0) + 1);
  // Ambiguous duplicate provider observations cannot establish cross-source disagreement.
  const observations = candidates.filter(job => job.source && counts.get(job.source) === 1);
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
