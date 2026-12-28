import { extractSkills, locationStatus, safeUrl, simulationSkills } from './matching.js';
import { postingFreshness } from './freshness.js';
import { jobField, classifyField, JOB_FIELDS } from './fields.js';
import { listingKey } from './listings.js';
import { skillNextStep } from './skill-next-step.js';

// A review queue, not a hiring score. All counts describe detected mentions.
export function dailyPlan(jobs, profile, { now = Date.now(), minutes = 30, saved = {} } = {}) {
  const budget = [15,30,60].includes(Number(minutes)) ? Number(minutes) : 30;
  const known = new Set(profile.skills || []);
  const bulletSkills = new Set(extractSkills((profile.bullets || []).join('\n')));
  const field = JOB_FIELDS.includes(profile.field) ? profile.field : classifyField(profile.headline || '');
  const inactiveIds = new Set(), inactiveKeys = new Set();
  for (const entry of Object.values(saved || {})) if (['Applied','Interview','Offer','Closed'].includes(entry.status) && entry.job) {
    inactiveIds.add(entry.job.id);
    if (listingKey(entry.job)) inactiveKeys.add(listingKey(entry.job));
  }
  const seen = new Set(), rows = [];
  for (const job of jobs || []) {
    if (!job.id || postingFreshness(job, now) !== 'recent' ||
        locationStatus(job.location, profile.country) !== 'supported' || !safeUrl(job.url)) continue;
    const key = listingKey(job) || job.id;
    if (inactiveIds.has(job.id) || inactiveKeys.has(key)) continue;
    if (seen.has(key)) continue;
    const skills = simulationSkills(job);
    const matches = skills.filter(s => known.has(s));
    const required = simulationSkills(job, 'required');
    const gaps = required.filter(s => !known.has(s));
    if (!skills.length || (!matches.length && (field === 'Other' || jobField(job) !== field))) continue;
    seen.add(key);
    const demonstrated = skills.filter(skill => bulletSkills.has(skill));
    rows.push({ job, matches, gaps, demonstrated, sameField:field !== 'Other' && jobField(job) === field,
      requiredMatches:required.filter(s => known.has(s)).length, hasRequired:required.length > 0 });
  }
  rows.sort((a,b) => b.requiredMatches - a.requiredMatches || Number(b.hasRequired) - Number(a.hasRequired) || a.gaps.length - b.gaps.length ||
    b.demonstrated.length - a.demonstrated.length || b.matches.length - a.matches.length ||
    Number(b.sameField) - Number(a.sameField) || String(a.job.id).localeCompare(String(b.job.id)));
  // Reserve time for one exercise only when a matching skill is actually missing.
  const shortlist = rows.slice(0, Math.min(3, Math.floor(budget / 5)));
  const gaps = new Map();
  for (const row of shortlist) for (const skill of row.gaps) {
    if (!gaps.has(skill)) gaps.set(skill, []);
    gaps.get(skill).push(row.job);
  }
  const skill = [...gaps].sort((a,b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))[0]?.[0];
  const practice = skill && budget - shortlist.length * 5 >= 15
    ? skillNextStep(shortlist.map(row => row.job), profile, skill, now) : null;
  return { shortlist, practice, minutes:budget, estimatedMinutes:shortlist.length * 5 + (practice ? 15 : 0) };
}
