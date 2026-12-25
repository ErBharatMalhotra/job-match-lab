import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { buildDecision } from '../src/lib/decision.js';
import { optimizeObservedResilience } from '../src/lib/observed-resilience.js';
import { groupListings, listingKey } from '../src/lib/listings.js';
import { isExplicitlyExpired } from '../src/lib/freshness.js';
import { jobField } from '../src/lib/fields.js';
import { locationStatus, safeUrl, simulationSkills } from '../src/lib/matching.js';

const path = 'evidence/benchmarks/observed-resilience-audit.json';
const check = process.argv.includes('--check');
const revision = check ? JSON.parse(readFileSync(path, 'utf8')).revision : process.argv[process.argv.indexOf('--revision') + 1];
if (!/^[a-f0-9]{40}$/.test(revision || '')) throw new Error('Supply a full --revision commit.');
const raw = execFileSync('git', ['show', revision + ':src/data/jobs.json'], { maxBuffer: 20 * 1024 * 1024 });
const snapshot = JSON.parse(raw), now = Date.parse(snapshot.generatedAt);
const jobs = groupListings(snapshot.jobs.filter(job => !isExplicitlyExpired(job, now)), now);
const profiles = [
  { country: 'India', field: 'Technology', skills: ['JavaScript', 'React', 'Git'] },
  { country: 'United States', field: 'Design & Creative', skills: ['Figma'] },
  { country: 'United Kingdom', field: 'Finance & Accounting', skills: ['Excel', 'Accounting'] },
  { country: 'Canada', field: 'Customer Support', skills: ['Customer support'] },
  { country: 'India', field: 'Education', skills: ['Teaching'] },
  { country: 'India', field: 'People & HR', skills: ['Recruiting', 'Excel'] },
  { country: 'United States', field: 'People & HR', skills: ['Recruiting', 'Excel'] },
  { country: 'India', field: 'all', skills: ['JavaScript', 'React', 'Git'] },
  { country: 'United States', field: 'all', skills: ['Python', 'SQL', 'Excel'] }
];
const costs = Object.fromEntries([...new Set(jobs.flatMap(j => j.skills || []))].map((s, i) => [s, [15, 20, 30][i % 3]]));

// Direct role-by-role evaluation, independent of the subset-sum optimizer.
function score(profile, basis, selected) {
  const known = new Set(profile.skills), expanded = new Set([...profile.skills, ...selected]);
  const roles = [];
  for (const job of jobs) {
    if (profile.field !== 'all' && jobField(job) !== profile.field || locationStatus(job.location, profile.country) !== 'supported') continue;
    const cues = simulationSkills(job, basis);
    if (!cues.some(s => !known.has(s)) || !cues.every(s => expanded.has(s))) continue;
    // Primary freshness follows the planner's scope, including legacy fallback.
    const seen = Date.parse(job.lastSeenAt || job.lastCheckedAt || '');
    if (!Number.isFinite(seen) || seen > now + 300000 || now - seen > 172800000 ||
      job.feedState && job.feedState !== 'seen' || isExplicitlyExpired(job, now)) continue;
    const observations = [];
    for (const o of [job, ...(job.alternates || [])]) {
      if (o !== job && (!listingKey(job) || listingKey(o) !== listingKey(job))) continue;
      const at = Date.parse(o.lastSeenAt || '');
      const required = simulationSkills(o, basis);
      if (!o.source || !safeUrl(o.url) || o.feedState !== 'seen' || !Number.isFinite(at) || at > now + 300000 ||
        now - at > 172800000 || isExplicitlyExpired(o, now) || profile.field !== 'all' && jobField(o) !== profile.field ||
        locationStatus(o.location, profile.country) !== 'supported' || !required.length || !required.every(s => expanded.has(s))) continue;
      observations.push(o.source.trim().toLowerCase());
    }
    roles.push([...new Set(observations)]);
  }
  const sources = new Set(roles.flat());
  const floor = sources.size ? Math.min(...[...sources].map(source => roles.filter(row => row.some(s => s !== source)).length)) : 0;
  return { count: roles.length, floor };
}

const results = [];
for (const profile of profiles) for (const basis of ['required', 'mentions']) {
  const options = { now, field: profile.field, basis, budget: 40, costs, goal: 'resilient' };
  const primary = buildDecision(jobs, profile, options);
  const candidates = primary.candidates.slice(0, 16);
  const observed = optimizeObservedResilience(jobs, profile, options, candidates, primary.selected);
  const baseline = score(profile, basis, primary.selected);
  if (!observed.available) { results.push({ country: profile.country, field: profile.field, basis, status: 'insufficient providers', baseline }); continue; }
  const actual = score(profile, basis, observed.skills);
  assert.deepEqual(actual, { count: observed.count, floor: observed.floor });
  // Independently enumerate a bounded top-eight pool and compare the optimum.
  const small = candidates.slice(0, 8);
  const limited = optimizeObservedResilience(jobs, profile, options, small, []);
  if (limited.available) {
    let best = { floor: 0, count: 0, hours: 0 };
    for (let mask = 1; mask < 2 ** small.length; mask++) {
      const chosen = small.filter((_, i) => mask & (1 << i));
      const hours = chosen.reduce((sum, c) => sum + c.hours, 0);
      if (hours > options.budget) continue;
      const value = { ...score(profile, basis, chosen.map(c => c.skill)), hours };
      if (value.floor > best.floor || value.floor === best.floor && (value.count > best.count ||
        value.count === best.count && value.hours < best.hours)) best = value;
    }
    assert.deepEqual({ floor: limited.floor, count: limited.count, hours: limited.hours }, best);
  }
  results.push({ country: profile.country, field: profile.field, basis, status: 'compared', baseline,
    observed: actual, independentTopEight: limited.available ? 'passed' : 'insufficient providers' });
}
const report = { revision, snapshotSha256: createHash('sha256').update(raw).digest('hex'), snapshotAt: snapshot.generatedAt,
  method: 'Grouped indexed postings, illustrative profiles and costs, 40h budget. Direct scoring and top-eight exhaustive checks.',
  limitations: 'Source matching does not establish identical requisitions, provider independence or user outcomes. No human study.', results };
if (check) assert.deepEqual(report, JSON.parse(readFileSync(path, 'utf8')));
else if (process.argv.includes('--write')) writeFileSync(path, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ scenarios: results.length, compared: results.filter(r => r.status === 'compared').length,
  improvedFloor: results.filter(r => r.observed && r.observed.floor > r.baseline.floor).length,
  reducedFloor: results.filter(r => r.observed && r.observed.floor < r.baseline.floor).length }));
