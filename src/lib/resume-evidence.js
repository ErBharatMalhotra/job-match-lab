import { extractSkills } from './matching.js';

// Report local text matches only. A keyword match does not prove proficiency.
export function resumeEvidenceForJob(job, profile = {}) {
  if (!job) return [];
  const bullets = (Array.isArray(profile.bullets) ? profile.bullets : []).filter(Boolean).map(text => String(text));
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

// Mirror the preview's selection and wording. Edited text remains draft text.
export function resumeDraftEvidenceForJob(job, profile = {}, { selected = null, overrides = {} } = {}) {
  const evidence = resumeEvidenceForJob(job, profile);
  const bullets = (Array.isArray(profile.bullets) ? profile.bullets : []).filter(Boolean).map(text => String(text));
  const draft = bullets.flatMap((original, index) => {
    if (Array.isArray(selected) && !selected.includes(index)) return [];
    const text = String(overrides?.[index] ?? original);
    return [{ index, text, edited: text !== original,
      skills: text !== original ? new Set(extractSkills(text)) : null }];
  });
  return evidence.map(item => {
    const draftBullets = draft.filter(bullet => bullet.edited
      ? bullet.skills.has(item.skill) : item.bulletIndexes.includes(bullet.index))
      .map(({ index, text, edited }) => ({ index, text, edited }));
    const draftStatus = draftBullets.some(bullet => !bullet.edited) ? 'included_original'
      : draftBullets.length ? 'edited_draft' : item.status === 'bullet_text' ? 'master_only' : 'none';
    return { ...item, draftStatus, draftBullets };
  });
}
