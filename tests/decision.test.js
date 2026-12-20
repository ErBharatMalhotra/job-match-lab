import { describe, expect, it } from 'vitest';
import { buildDecision, decisionSettings } from '../src/lib/decision.js';

const now = Date.parse('2026-12-20T12:00:00Z');
const profile = { country: 'India', skills: ['React'] };
function job(id, skills, extra = {}) {
  return { id, title: 'Software Engineer', field: 'Technology', location: 'India',
    feedState: 'seen', lastSeenAt: new Date(now).toISOString(), skills,
    skillEvidence: Object.fromEntries(skills.map(skill => [skill, 'required'])), ...extra };
}
const jobs = [
  job('a', ['React']), job('b', ['React', 'SQL']), job('c', ['React', 'Python']),
  job('d', ['React', 'SQL', 'Python']), job('restricted', ['React'], { location: 'US' }),
  job('unknown', ['React'], { location: 'Remote' }),
  job('no-cues', ['React'], { skillEvidence: { React: 'preferred' } }),
  job('stale', ['React'], { lastSeenAt: '2026-12-01T00:00:00Z' })
];

describe('apply or learn decisions', () => {
  it('normalizes persisted settings and discards unknown skills and fields', () => {
    expect(decisionSettings({ field: 'invalid', query: 'x'.repeat(150), budget: 9000,
      costs: { SQL: 0, Python: 9000, invalid: 1 } })).toEqual({
      field: 'all', query: 'x'.repeat(120), basis: 'required', budget: 1000, costs: { SQL: 1, Python: 1000 }
    });
    expect(decisionSettings(null)).toEqual({ field: 'all', query: '', basis: 'required', budget: 40, costs: {} });
  });
  it('separates current coverage, hypothetical coverage and uncertainty', () => {
    const result = buildDecision(jobs, profile, { now, budget: 25, costs: { SQL: 10, Python: 15 } });
    expect(result.apply.map(j => j.id)).toEqual(['a']);
    expect(result.newly.map(j => j.id)).toEqual(['b', 'c', 'd']);
    expect(result.counts).toEqual({ recent: 7, restricted: 1, unknown: 1, noCues: 1, comparable: 4 });
    expect(result.hours).toBe(25);
    expect(result.contributions).toEqual(expect.arrayContaining([
      { skill: 'SQL', postingsLost: 2 }, { skill: 'Python', postingsLost: 2 }
    ]));
    expect(profile.skills).toEqual(['React']);
  });
  it('respects budget, field, role, and missing required cues', () => {
    const options = { now, budget: 10, costs: { SQL: 10, Python: 15 } };
    expect(buildDecision(jobs, profile, options).newly.map(j => j.id)).toEqual(['b']);
    expect(buildDecision(jobs, profile, { ...options, budget: 0 }).newly).toEqual([]);
    expect(buildDecision(jobs, profile, { ...options, field: 'Healthcare' }).counts.recent).toBe(0);
    expect(buildDecision(jobs, profile, { ...options, query: 'software engineer' }).counts.recent).toBe(7);
    expect(buildDecision(jobs, profile, { ...options, query: 'nurse' }).apply).toEqual([]);
  });
  it('handles invalid costs and budgets without inventing required cues', () => {
    const result = buildDecision([job('a', ['SQL'])], profile, { now, budget: 20, costs: { SQL: NaN } });
    expect(result.hours).toBe(20);
    expect(result.newly).toHaveLength(1);
    expect(buildDecision([job('a', [])], profile, { now, budget: -5 }).counts.noCues).toBe(1);
  });
  it('includes optional mentions only when explicitly selected', () => {
    const row = job('a', ['React', 'SQL'], { skillEvidence: { React: 'required', SQL: 'preferred' } });
    expect(buildDecision([row], profile, { now }).apply).toHaveLength(1);
    const result = buildDecision([row], profile, { now, basis: 'mentions', budget: 20 });
    expect(result.apply).toHaveLength(0);
    expect(result.newly).toHaveLength(1);
    expect(result.basis).toBe('mentions');
  });
  it('matches an independent exhaustive subset oracle on generated cases', () => {
    const skills = ['SQL', 'Python', 'Docker', 'Git', 'Excel'];
    for (let seed = 1; seed <= 35; seed++) {
      const rows = Array.from({ length: 12 }, (_, i) =>
        job(String(i), ['React', ...skills.filter((_, k) => ((seed * (i + 3) + i * 7 + k * 11) >> (k % 3)) % 3 === 0)]));
      const costs = Object.fromEntries(skills.map((skill, i) => [skill, 2 + ((seed + i * 3) % 9)]));
      const budget = seed % 22;
      const result = buildDecision(rows, profile, { now, budget, costs });
      let bestCount = 0, bestHours = 0;
      const baseCount = rows.filter(row => row.skills.every(skill => profile.skills.includes(skill))).length;
      for (let mask = 0; mask < 2 ** skills.length; mask++) {
        const chosen = skills.filter((_, i) => Math.floor(mask / 2 ** i) % 2);
        const hours = chosen.reduce((sum, skill) => sum + costs[skill], 0);
        if (hours > budget) continue;
        const count = rows.filter(row => row.skills.every(skill => [...profile.skills, ...chosen].includes(skill))).length - baseCount;
        if (count > bestCount || (count === bestCount && hours < bestHours)) { bestCount = count; bestHours = hours; }
      }
      expect(result.newly.length).toBe(bestCount);
      expect(result.hours).toBe(bestHours);
    }
  });
});
