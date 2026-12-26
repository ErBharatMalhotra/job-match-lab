import { safeUrl, SKILLS } from './matching.js';
import { JOB_FIELDS } from './fields.js';
import { COUNTRIES } from './scenarios.js';
import { listingKey } from './listings.js';

const text = (value, max) => typeof value === 'string' && value.length <= max;
export function validDecisionReplay(value) {
  if (!value || typeof value !== 'object' || !Number.isFinite(Date.parse(value.at)) ||
      !COUNTRIES.includes(value.country) || !(value.field === 'all' || JOB_FIELDS.includes(value.field)) ||
      !text(value.query, 120) || !['required','mentions'].includes(value.basis) ||
      !Number.isFinite(value.budget) || value.budget < 0 || value.budget > 1000 ||
      !text(value.scopeKey, 10000) || !['coverage','resilient'].includes(value.goal) ||
      !Array.isArray(value.confirmed) || !value.confirmed.every(s => SKILLS.includes(s)) ||
      !Array.isArray(value.skills) || !value.skills.every(s => SKILLS.includes(s)) ||
      !Array.isArray(value.rows) || value.rows.length > 10000) return false;
  return value.rows.every(row => row && text(row.id, 500) && text(row.title, 300) && text(row.source, 100) &&
    text(row.url, 2000) && (!row.url || !!safeUrl(row.url)) &&
    (row.matchKey === undefined || text(row.matchKey, 1000)) && ['now','plan'].includes(row.state)) &&
    new Set(value.rows.map(row => row.id)).size === value.rows.length;
}

export function createDecisionReplay(result, profile, settings, now = Date.now()) {
  const rows = [...result.apply.map(job => [job, 'now']), ...result.newly.map(job => [job, 'plan'])]
    .map(([job, state]) => ({ id:job.id, title:job.title, source:job.source || '', url:safeUrl(job.url),
      matchKey:listingKey(job) || '', state }));
  const snapshot = { at:new Date(now).toISOString(), country:profile.country, field:settings.field,
    query:settings.query, basis:result.basis, budget:Number(settings.budget) || 0, goal:settings.goal || 'coverage',
    confirmed:[...(profile.skills || [])], skills:[...result.selected],
    scopeKey:JSON.stringify([profile.country, [...(profile.skills || [])].sort(), settings.field, settings.query,
      settings.basis, settings.goal, settings.budget, Object.entries(settings.costs || {}).sort(),
      Object.entries(settings.upperCosts || {}).sort(), [...result.selected].sort()]), rows };
  return validDecisionReplay(snapshot) ? snapshot : null;
}

export function compareDecisionReplay(previous, current) {
  if (!validDecisionReplay(previous) || !validDecisionReplay(current)) return null;
  const before = new Map(previous.rows.map(row => [row.id, row]));
  const after = new Map(current.rows.map(row => [row.id, row]));
  const gained = current.rows.filter(row => !before.has(row.id));
  const lost = previous.rows.filter(row => !after.has(row.id));
  const byKey = rows => {
    const map = new Map();
    for (const row of rows) if (row.matchKey) map.set(row.matchKey, [...(map.get(row.matchKey) || []), row]);
    return map;
  };
  const lostKeys = byKey(lost), gainedKeys = byKey(gained);
  const possibleMatches = lost.flatMap(old => {
    const matches = gainedKeys.get(old.matchKey) || [];
    return old.matchKey && lostKeys.get(old.matchKey)?.length === 1 && matches.length === 1
      ? [{ before:old, after:matches[0] }] : [];
  });
  const attributionChanged = current.rows.filter(row => before.has(row.id) &&
    (before.get(row.id).source !== row.source || before.get(row.id).url !== row.url))
    .map(row => ({ ...row, previousSource:before.get(row.id).source }));
  const displayedScope = value => JSON.stringify([value.country, value.field, value.query, value.basis, value.budget,
    value.goal, [...value.confirmed].sort(), [...value.skills].sort()]);
  return { gained, lost, possibleMatches, attributionChanged,
    changed:current.rows.filter(row => before.has(row.id) && before.get(row.id).state !== row.state)
      .map(row => ({ ...row, previousState:before.get(row.id).state })),
    scopeChanged:previous.scopeKey !== current.scopeKey || displayedScope(previous) !== displayedScope(current),
    skillsAdded:current.skills.filter(skill => !previous.skills.includes(skill)),
    skillsRemoved:previous.skills.filter(skill => !current.skills.includes(skill)) };
}
