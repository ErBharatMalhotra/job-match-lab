import { extractSkills } from './matching.js';

// Report local text matches only. A keyword match does not prove proficiency.
export function resumeEvidenceForJob(job, profile = {}) {
  if (!job) return [];
  const bullets = (Array.isArray(profile.bullets) ? profile.bullets : []).map(text => String(text || ''));
  const listedSkills = new Set(extractSkills((Array.isArray(profile.skills) ? profile.skills : []).join('\n')));
  const bulletSkills = bullets.map(text => new Set(extractSkills(text)));
  return [...new Set(Array.isArray(job.skills) ? job.skills : [])].map(skill => {
    const bulletIndexes = bulletSkills.flatMap((skills, index) => skills.has(skill) ? [index] : []);
    return {
      skill,
      importance: job.skillEvidence?.[skill] || 'mentioned',
      status: bulletIndexes.length ? 'bullet_text' : listedSkills.has(skill) ? 'skills_list_only' : 'not_found',
      bulletIndexes,
      bullets: bulletIndexes.map(index => bullets[index])
    };
  });
}
