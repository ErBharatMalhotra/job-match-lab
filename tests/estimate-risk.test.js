import { describe, expect, it } from 'vitest';
import { analyzeEstimateBounds } from '../src/lib/decision.js';

const now = Date.parse('2026-12-24T12:00:00Z');
const profile = { country: 'India', skills: [] };
const job = (id, skills) => ({ id, title: 'Engineer', field: 'Technology', location: 'India',
  feedState: 'seen', lastSeenAt: new Date(now).toISOString(), source: id[0],
  skills, skillEvidence: Object.fromEntries(skills.map(s => [s, 'required'])) });

describe('simultaneous estimate bounds', () => {
  it('reports an over-budget plan and the listings exchanged by a feasible alternative', () => {
    const rows = [job('a1', ['SQL']), job('a2', ['SQL']), job('a3', ['SQL']),
      job('b1', ['Python']), job('b2', ['Python'])];
    const result = analyzeEstimateBounds(rows, profile, { now, budget: 20, costs: { SQL: 20, Python: 20 } },
      { SQL: 30, Python: 20 });
    expect(result.nominal.selected).toEqual(['SQL']);
    expect(result.activeUpperHours).toBe(30);
    expect(result.activeWithinBudget).toBe(false);
    expect(result.cautious.selected).toEqual(['Python']);
    expect(result.cautious.hours).toBe(20);
    expect(result.gained.map(j => j.id)).toEqual(['b1', 'b2']);
    expect(result.lost.map(j => j.id)).toEqual(['a1', 'a2', 'a3']);
  });
  it('applies bounds jointly and clamps invalid or lower estimates', () => {
    const rows = [job('a1', ['SQL']), job('b1', ['Python'])];
    const result = analyzeEstimateBounds(rows, profile, { now, budget: 40, costs: { SQL: 20, Python: 20 } },
      { SQL: 10000, Python: 1 });
    expect(result.bounds).toEqual({ SQL: { lower: 20, upper: 1000 }, Python: { lower: 20, upper: 20 } });
    expect(result.activeUpperHours).toBe(1020);
    expect(result.cautious.selected).toEqual(['Python']);
    const defaults = analyzeEstimateBounds(rows, profile, { now, budget: 40, costs: { SQL: 20, Python: 20 } });
    expect(defaults.activeUpperHours).toBe(50);
    expect(defaults.cautious.newly).toHaveLength(1);
  });
  it('compares against the active custom plan and preserves fractional estimates', () => {
    const rows = [job('a1', ['SQL']), job('b1', ['Python'])];
    const result = analyzeEstimateBounds(rows, profile, { now, budget: 12.5, selectedSkills: ['Python'],
      costs: { SQL: 10, Python: 10.5 } }, { SQL: 12, Python: 13.25 });
    expect(result.activeUpperHours).toBe(13.25);
    expect(result.cautious.selected).toEqual(['SQL']);
    expect(result.lost.map(j => j.id)).toEqual(['b1']);
  });
});
