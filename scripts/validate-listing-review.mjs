import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { applyListingReview, updateListingReview } from '../src/lib/listing-skill-review.js';
import { listingReviewImpact } from '../src/lib/listing-review-impact.js';
import { buildDecision } from '../src/lib/decision.js';

// Deterministic synthetic cases. The reference uses fixture facts directly,
// independently of the application scope, cue and impact helpers.
const seed = 7242026;
let state = seed;
const random = n => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return Math.floor(state / 0x100000000 * n); };
const pick = list => list[random(list.length)];
const skills = ['SQL', 'Python', 'Excel', 'React'];
const labels = ['required', 'preferred', 'optional', 'mentioned', 'exclude'];
const now = Date.parse('2026-12-23T12:00:00Z');
const report = { seed, scenarios: 300, postings: 0, activeReviews: 0, staleReviews: 0,
  coverageGains: 0, coverageLosses: 0, plannerComparisons: 0,
  limitation: 'Synthetic bounded fixtures verify calculation and propagation. They do not validate employer requirements or user outcomes.' };

for (let scenario = 0; scenario < report.scenarios; scenario++) {
  const source = [], expectedReviews = new Map();
  let reviews = {};
  for (let i = 0; i < 20; i++) {
    const id = 'fixture-' + i;
    const present = skills.filter(() => random(3) !== 0);
    const evidence = Object.fromEntries(present.map(skill => [skill, pick(labels.slice(0, 4))]));
    const recent = random(5) !== 0;
    const india = random(4) !== 0;
    const field = pick(['Technology', 'Finance & Accounting']);
    const title = pick(['Analyst', 'Engineer']);
    const job = { id, title, company: 'Fixture', source: 'Fixture', url: 'https://example.com/' + id,
      location: india ? 'India' : 'United States', field, skills: present, skillEvidence: evidence,
      descriptionHash: 'v1', feedState: recent ? 'seen' : 'not_in_latest_feed',
      lastSeenAt: '2026-12-23T11:00:00Z' };
    const corrections = {};
    if (random(3) !== 0) {
      const skill = pick(skills), label = pick(labels);
      corrections[skill] = label;
      reviews = updateListingReview(reviews, job, skill, label);
      if (random(4) === 0) job.descriptionHash = 'v2';
      expectedReviews.set(id, { corrections, stale: job.descriptionHash === 'v2' });
    }
    source.push(job);
  }
  const local = source.map(job => applyListingReview(job, reviews));
  const profile = { country: 'India', skills: skills.filter(() => random(2) === 0) };
  const selected = skills.filter(() => random(2) === 0);
  const field = pick(['all', 'Technology', 'Finance & Accounting']);
  const query = pick(['', 'analyst', 'engineer']);
  const basis = pick(['required', 'mentions']);
  const expanded = new Set([...profile.skills, ...selected]);
  const expected = { reviewed: 0, sourceComparable: 0, localComparable: 0,
    sourceCovered: 0, localCovered: 0, changes: [] };
  const cues = evidence => Object.keys(evidence).filter(skill => basis === 'mentions' || evidence[skill] === 'required');
  const covered = list => list.length > 0 && list.every(skill => expanded.has(skill));
  for (const job of source) {
    const review = expectedReviews.get(job.id);
    report.postings++;
    if (review) report[review.stale ? 'staleReviews' : 'activeReviews']++;
    const effective = { ...job.skillEvidence };
    if (review && !review.stale) for (const [skill, label] of Object.entries(review.corrections)) {
      if (label === 'exclude') delete effective[skill]; else effective[skill] = label;
    }
    const actual = local.find(item => item.id === job.id);
    assert.deepEqual([...actual.skills].sort(), Object.keys(effective).sort());
    assert.deepEqual(actual.skillEvidence, effective);
    if (job.feedState !== 'seen' || job.location !== 'India' ||
        (field !== 'all' && field !== job.field) || (query && !job.title.toLowerCase().includes(query))) continue;
    const a = cues(job.skillEvidence), b = cues(effective);
    const ac = covered(a), bc = covered(b);
    expected.sourceComparable += Number(a.length > 0);
    expected.localComparable += Number(b.length > 0);
    expected.sourceCovered += Number(ac);
    expected.localCovered += Number(bc);
    if (review && !review.stale) {
      expected.reviewed++;
      if (ac !== bc) expected.changes.push(job.id);
    }
  }
  const actual = listingReviewImpact(local, profile, { now, field, query, basis }, selected);
  assert.deepEqual({ ...actual, changes: actual.changes.map(c => c.id) }, expected);
  const expandedProfile = { ...profile, skills: [...expanded] };
  const sourcePlan = buildDecision(source, expandedProfile, { now, field, query, basis, budget: 0 });
  const localPlan = buildDecision(local, expandedProfile, { now, field, query, basis, budget: 0 });
  assert.equal(sourcePlan.apply.length, expected.sourceCovered);
  assert.equal(localPlan.apply.length, expected.localCovered);
  assert.equal(sourcePlan.counts.comparable, expected.sourceComparable);
  assert.equal(localPlan.counts.comparable, expected.localComparable);
  report.plannerComparisons += 2;
  for (const change of actual.changes) report[change.localCovered ? 'coverageGains' : 'coverageLosses']++;
}
const path = new URL('../evidence/benchmarks/listing-review-validation.json', import.meta.url);
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--write')) await writeFile(path, output);
else assert.equal((await readFile(path, 'utf8')).replace(/\r\n/g, '\n'), output, 'Validation report differs');
console.log(JSON.stringify(report, null, 2));
