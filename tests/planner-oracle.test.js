import { describe, expect, it } from 'vitest';
import { analyzeEstimateBounds, buildDecision, buildSkillHourStability } from '../src/lib/decision.js';

const now = Date.parse('2026-12-22T12:00:00Z');
const names = ['SQL', 'Python', 'Git', 'Docker', 'Excel', 'React'];
let seed = 0x728ab1;
function random(n) {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return (seed >>> 0) % n;
}
function fixture(unknown = false) {
  return Array.from({ length: 14 }, (_, i) => {
    const skills = names.filter(() => random(3) === 0);
    if (!skills.length) skills.push(names[random(names.length)]);
    const source = unknown && i === 0 ? '' : ['A', 'B', 'C'][random(3)];
    return { id: String(i), title: 'Engineer', field: 'Technology', location: 'India',
      feedState: 'seen', lastSeenAt: new Date(now).toISOString(), source, skills,
      skillEvidence: Object.fromEntries(skills.map(s => [s, 'required'])) };
  });
}

// Independent exhaustive subset enumeration. Fixtures use quarter-hour values.
function oracle(rows, costs, budget, goal) {
  const frequency = new Map();
  for (const row of rows) for (const skill of row.skills) frequency.set(skill, (frequency.get(skill) || 0) + 1);
  const ordered = [...frequency].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).map(([s]) => s);
  const sources = new Set(rows.map(r => r.source).filter(Boolean));
  const resilient = goal === 'resilient' && sources.size >= 2 && rows.every(r => !!r.source);
  let best = { skills: [], ids: [], hours: 0, floor: 0, mask: 0 };
  for (let mask = 1; mask < 2 ** ordered.length; mask++) {
    const skills = ordered.filter((_, i) => Math.floor(mask / 2 ** i) % 2);
    const units = skills.reduce((n,s) => n + Math.round(costs[s] * 100), 0);
    if (units > Math.round(budget * 100)) continue;
    const covered = rows.filter(r => r.skills.every(s => skills.includes(s)));
    const counts = new Map();
    for (const r of covered) counts.set(r.source, (counts.get(r.source) || 0) + 1);
    const floor = covered.length - Math.max(0, ...counts.values());
    const hours = units / 100;
    const better = resilient && floor !== best.floor ? floor > best.floor :
      covered.length !== best.ids.length ? covered.length > best.ids.length :
      hours !== best.hours ? hours < best.hours : mask < best.mask;
    if (better) best = { skills, ids: covered.map(r => r.id), hours, floor, mask };
  }
  return best;
}

describe('independent planner oracle', () => {
  it('checks simultaneous upper estimates against independent enumeration', () => {
    for (let trial = 0; trial < 20; trial++) {
      const rows = fixture(trial % 4 === 0);
      const costs = Object.fromEntries(names.map(s => [s, (4 + random(30)) / 4]));
      const upper = Object.fromEntries(names.map(s => [s, costs[s] + random(20) / 4]));
      const budget = random(100) / 4;
      for (const goal of ['coverage', 'resilient']) {
        const expected = oracle(rows, upper, budget, goal);
        const actual = analyzeEstimateBounds(rows, { country: 'India', skills: [] },
          { now, budget, costs, goal }, upper);
        expect(actual.cautious.selected).toEqual(expected.skills);
        expect(actual.cautious.hours).toBe(expected.hours);
        expect(actual.cautious.newly.map(r => r.id)).toEqual(expected.ids);
        expect(actual.activeWithinBudget).toBe(actual.activeUpperHours <= budget);
      }
    }
  });
  it('checks coverage, source loss, tie breaks and fallback on 40 seeded fixtures', () => {
    for (let trial = 0; trial < 40; trial++) {
      const rows = fixture(trial % 4 === 0);
      const costs = Object.fromEntries(names.map(s => [s, (4 + random(36)) / 4]));
      const budget = random(120) / 4;
      for (const goal of ['coverage', 'resilient']) {
        const expected = oracle(rows, costs, budget, goal);
        const actual = buildDecision(rows, { country: 'India', skills: [] }, { now, budget, costs, goal });
        expect(actual.selected).toEqual(expected.skills);
        expect(actual.newly.map(r => r.id)).toEqual(expected.ids);
        expect(actual.hours).toBe(expected.hours);
      }
    }
  });
  it('checks stability against independent enumeration at every whole hour', () => {
    const rows = fixture();
    const costs = Object.fromEntries(names.map(s => [s, (4 + random(36)) / 4]));
    const skill = rows[0].skills[0], budget = 22.75;
    for (const goal of ['coverage', 'resilient']) {
      const stability = buildSkillHourStability(rows, { country: 'India', skills: [] }, { now, budget, costs, goal }, skill);
      const baseline = oracle(rows, costs, budget, goal);
      let nearest = null;
      for (let hour = 1; hour <= 1000; hour++) {
        const expected = oracle(rows, { ...costs, [skill]: hour }, budget, goal);
        const range = stability.ranges.find(r => hour >= r.min && hour <= r.max);
        expect(range.skills).toEqual(expected.skills);
        expect(range.covered).toBe(expected.ids.length);
        expect(range.gained).toBe(expected.ids.filter(id => !baseline.ids.includes(id)).length);
        expect(range.lost).toBe(baseline.ids.filter(id => !expected.ids.includes(id)).length);
        if (expected.skills.join('|') !== baseline.skills.join('|') &&
            (nearest === null || Math.abs(hour - costs[skill]) < Math.abs(nearest - costs[skill]))) nearest = hour;
      }
      expect(stability.nearestChange).toBe(nearest);
    }
  });
});
