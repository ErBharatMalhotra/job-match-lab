import { locationStatus, simulationSkills } from './matching.js';
import { EXECUTABLE_TASKS } from './executable-practice.js';
import { GUIDED_PRACTICE } from './guided-practice.js';

// Only link exercises that explicitly practice the named skill.
const taskForSkill = { SQL:'ticket-counts', JavaScript:'unique-ids' };

export function skillGapAction(jobs, baseSkills, addedSkills, country, basis = 'required') {
  const base = new Set(baseSkills), expanded = new Set([...baseSkills, ...addedSkills]);
  const partial = [], complete = [], next = new Map(), seen = new Set();
  for (const job of jobs) {
    if (seen.has(job.id)) continue;
    seen.add(job.id);
    if (locationStatus(job.location, country) !== 'supported') continue;
    const skills = simulationSkills(job, basis);
    if (!skills.length) continue;
    const before = skills.filter(skill => !base.has(skill));
    const remaining = skills.filter(skill => !expanded.has(skill));
    if (!before.length || remaining.length >= before.length) continue;
    const row = { job, before, remaining };
    if (!remaining.length) { complete.push(row); continue; }
    partial.push(row);
    for (const skill of remaining) {
      const entry = next.get(skill) || { skill, postings:0, completes:0 };
      entry.postings++;
      if (remaining.length === 1) entry.completes++;
      next.set(skill, entry);
    }
  }
  const recommendations = [...next.values()].sort((a, b) => b.completes - a.completes ||
    b.postings - a.postings || a.skill.localeCompare(b.skill)).map(entry => {
    const task = EXECUTABLE_TASKS.find(item => item.id === taskForSkill[entry.skill] && item.language === entry.skill);
    return { ...entry, taskId:task?.id || GUIDED_PRACTICE.find(item => item.skill === entry.skill)?.id || null };
  });
  return { partial, complete, recommendations };
}
