import assert from 'node:assert/strict';
import { buildDecision } from '../src/lib/decision.js';
import { SKILLS } from '../src/lib/matching.js';

let seed = 481516;
function random(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed % n;
}
const now = Date.parse('2026-12-20T12:00:00Z');
const skills = SKILLS.slice(0, 17);
assert.equal(skills.length, 17);
for (let trial = 0; trial < 40; trial++) {
  const costs = Object.fromEntries(skills.map(s => [s, (2 + random(10)) / 2]));
  const rows = skills.map((s, i) => [s, skills[(i + 1 + random(16)) % 17]]);
  for (let i = 0; i < 8; i++) rows.push([skills[random(17)]]);
  const jobs = rows.map((skills, i) => ({
    id: String(i), location: 'India', skills, feedState: 'seen',
    lastSeenAt: new Date(now).toISOString(),
    skillEvidence: Object.fromEntries(skills.map(s => [s, 'required']))
  }));
  const budget = random(13) / 2;
  const result = buildDecision(jobs, { country: 'India', skills: [] }, { now, budget, costs });
  // Enumerate affordable subsets independently using a recursive search.
  let optimum = 0;
  const chosen = new Set();
  function visit(i, spent) {
    if (spent > budget) return;
    if (i === skills.length) {
      optimum = Math.max(optimum, rows.filter(row => row.every(s => chosen.has(s))).length);
      return;
    }
    visit(i + 1, spent);
    chosen.add(skills[i]);
    visit(i + 1, spent + costs[skills[i]]);
    chosen.delete(skills[i]);
  }
  visit(0, 0);
  assert.ok(result.newly.length <= optimum && optimum <= result.optimality.upperBound);
  assert.ok(result.hours <= budget);
  if (result.optimality.coverageProven) assert.equal(result.newly.length, optimum);
  const selected = new Set(result.selected);
  const remaining = rows.map(row => [...new Set(row)].filter(s => !selected.has(s))).filter(row => row.length);
  const cheapest = Math.min(...remaining.map(row => row.reduce((sum, s) => sum + costs[s], 0)));
  assert.equal(result.nextStep?.cost ?? Infinity, cheapest);
}
console.log('40 independent exhaustive cases passed, including omitted candidates and fractional costs.');
