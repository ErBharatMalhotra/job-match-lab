import { locationStatus, simulationSkills } from './matching.js';
import { postingFreshness } from './freshness.js';

// Editorial task-to-skill links for exploration, not measured AI exposure.
// Occupation descriptions are paraphrased from the linked O*NET resources.
export const TASK_ROLES = [
  { id:'bi', title:'Business intelligence', code:'15-2051.01',
    titles:/\b(?:business intelligence|bi analyst|data analyst)\b/i,
    tasks:[
      { id:'report', label:'Prepare reports', skills:['SQL','Excel','Financial reporting'] },
      { id:'interpret', label:'Check and explain findings', skills:['Statistics','Research','SQL'] }
    ] },
  { id:'project', title:'Project management', code:'13-1082.00',
    titles:/\b(?:project manager|project management|project specialist)\b/i,
    tasks:[
      { id:'status', label:'Prepare project updates', skills:['Project management','Excel','Agile'] },
      { id:'coordinate', label:'Resolve stakeholder priorities', skills:['Negotiation','Project management','Product management'] }
    ] },
  { id:'management', title:'Management analysis', code:'13-1111.00',
    titles:/\b(?:management analyst|management consultant|business analyst)\b/i,
    tasks:[
      { id:'study', label:'Analyze operational information', skills:['Excel','Research','Statistics'] },
      { id:'advise', label:'Discuss options with management', skills:['Negotiation','Research','Project management'] }
    ] }
];

export function taskFocusEvidence(jobs, profile, roleId, now = Date.now(), mode = 'mentions') {
  const role = TASK_ROLES.find(item => item.id === roleId);
  if (!role) return null;
  const known = new Set(profile.skills || []), seen = new Set();
  const rows = [];
  for (const job of jobs) {
    if (!job.id || seen.has(job.id)) continue;
    seen.add(job.id);
    if (!role.titles.test(job.title || '') || postingFreshness(job, now) !== 'recent' ||
      locationStatus(job.location, profile.country) !== 'supported') continue;
    const skills = simulationSkills(job);
    if (skills.length) rows.push({ job, skills });
  }
  const tasks = role.tasks.map(task => {
    const options = task.skills.filter(skill => !known.has(skill)).map(skill => {
      const matches = rows.filter(row => row.skills.includes(skill) &&
        (mode !== 'explicit' || ['required','preferred'].includes(row.job.skillEvidence?.[skill]))).map(row => row.job);
      const cues = { required:0, preferred:0, optional:0, mentioned:0, unknown:0 };
      for (const job of matches) {
        const cue = job.skillEvidence?.[skill];
        cues[Object.hasOwn(cues, cue) && cue !== 'unknown' ? cue : 'unknown']++;
      }
      return { skill, matches, cues };
    }).filter(option => option.matches.length).sort((a, b) =>
      b.matches.length - a.matches.length || a.skill.localeCompare(b.skill));
    return { ...task, options };
  });
  return { role, listings:rows.length, tasks };
}
