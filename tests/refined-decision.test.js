import { describe, expect, it } from 'vitest';
import { buildDecision, refineDecision, planningDataKey } from '../src/lib/decision.js';
import { SKILLS } from '../src/lib/matching.js';

const now = Date.parse('2026-12-23T00:00:00Z');
const profile = { country: 'India', skills: [] };
const job = (id, skills, source = 'A') => ({ id: String(id), skills, source, location: 'India',
  feedState: 'seen', lastSeenAt: new Date(now).toISOString(),
  skillEvidence: Object.fromEntries(skills.map(s => [s, 'required'])) });

describe('broader planner search', () => {
  it('invalidates reviewed plans when planning data changes or a posting expires', () => {
    const rows = [job(1, ['SQL'])];
    const key = planningDataKey(rows, now);
    expect(planningDataKey(rows, now + 60000)).toBe(key);
    expect(planningDataKey(rows, now + 48 * 60 * 60 * 1000 + 1)).not.toBe(key);
    for (const change of [{ location: 'US' }, { source: 'B' }, { category: 'Finance' },
      { skillEvidence: { SQL: 'mentioned' } }, { feedState: 'source_unavailable' }]) {
      expect(planningDataKey([{ ...rows[0], ...change }], now)).not.toBe(key);
    }
  });
  it('uses effective field classification when invalidating a reviewed plan', () => {
    const storedOther = { ...job('legacy-other', ['SQL']), title: 'Accounts Payable Specialist', field: 'Other' };
    const normalized = { ...storedOther, field: 'Finance & Accounting' };
    expect(planningDataKey([storedOther], now)).toBe(planningDataKey([normalized], now));
    expect(planningDataKey([{ ...storedOther, title: 'Unusual role' }], now)).not.toBe(planningDataKey([storedOther], now));
  });
  it('finds an affordable skill omitted by the frequency pool', () => {
    const skills = SKILLS.slice(0, 17);
    const rows = skills.flatMap((s, i) => Array.from({ length: i < 16 ? 2 : 1 }, (_, n) => job(i + ':' + n, [s])));
    const costs = Object.fromEntries(skills.map((s, i) => [s, i < 16 ? 1000 : 1]));
    expect(buildDecision(rows, profile, { now, budget: 1, costs }).newly).toHaveLength(0);
    const result = refineDecision(rows, profile, { now, budget: 1, costs });
    expect(result.selected).toEqual([skills[16]]);
    expect(result.newly).toHaveLength(1);
    expect(result.complete).toBe(true);
    expect(result.upperBound).toBe(1);
  });

  it('matches exhaustive subsets on small coverage and resilience fixtures', () => {
    const skills = ['SQL', 'Python', 'Git', 'Docker', 'Excel'];
    const costs = { SQL: 2, Python: 3, Git: 1, Docker: 4, Excel: 2 };
    for (let seed = 1; seed <= 12; seed++) {
      const rows = Array.from({ length: 9 }, (_, i) => job(i, skills.filter((_, j) =>
        ((seed * 17 + i * 7 + j * 11) % (j + 3)) === 0), ['A', 'B', 'C'][i % 3]))
        .filter(row => row.skills.length);
      for (const goal of ['coverage', 'resilient']) for (const budget of [2, 5, 8]) {
        let best = [0, 0, 0];
        for (let mask = 0; mask < 32; mask++) {
          const selected = skills.filter((_, i) => mask & (1 << i));
          const hours = selected.reduce((sum, s) => sum + costs[s], 0);
          if (hours > budget) continue;
          const covered = rows.filter(row => row.skills.every(s => selected.includes(s)));
          const floor = covered.length - Math.max(0, ...['A', 'B', 'C'].map(s => covered.filter(r => r.source === s).length));
          const value = [goal === 'resilient' ? floor : covered.length, covered.length, -hours];
          if (value[0] > best[0] || value[0] === best[0] && (value[1] > best[1] ||
            value[1] === best[1] && value[2] > best[2])) best = value;
        }
        const result = refineDecision(rows, profile, { now, budget, costs, goal }, { nodes: 2000, branches: 32 });
        expect(result.complete).toBe(true);
        expect([goal === 'resilient' && result.goal === 'resilient' ? result.remainingWithoutLargest : result.newly.length,
          result.newly.length, result.hours ? -result.hours : 0]).toEqual(best);
      }
    }
  });

  it('preserves the seed and reports limits when search is truncated', () => {
    const rows = ['SQL', 'Python', 'Git', 'Docker'].map((s, i) => job(i, [s]));
    const result = refineDecision(rows, profile, { now, budget: 20 }, { nodes: 1, branches: 1 });
    expect(result.newly.length).toBeGreaterThanOrEqual(result.baselineCount);
    expect(result.truncated).toBe(true);
    expect(result.upperBound).toBeGreaterThanOrEqual(result.newly.length);
  });

  it('applies a broader selection to evidence, costs and next steps without changing the profile', () => {
    const skills = SKILLS.slice(0, 17);
    const rows = skills.flatMap((s, i) => Array.from({ length: i < 16 ? 2 : 1 }, (_, n) =>
      job(i + ':' + n, [s], i % 2 ? 'B' : 'A')));
    const costs = Object.fromEntries(skills.map((s, i) => [s, i < 16 ? 1000 : 1]));
    const options = { now, budget: 1, costs };
    expect(buildDecision(rows, profile, options).missingSkills).toContain(skills[16]);
    const refined = refineDecision(rows, profile, options);
    const active = buildDecision(rows, profile, { ...options, selectedSkills: refined.selected });
    expect(active.customPlan).toBe(true);
    expect(active.selected).toEqual([skills[16]]);
    expect(active.newly).toHaveLength(1);
    expect(active.hours).toBe(1);
    expect(active.candidates.some(c => c.skill === skills[16])).toBe(true);
    expect(active.contributions).toEqual([{ skill: skills[16], postingsLost: 1 }]);
    expect(active.nextStep.extra).toBe(1000);
    expect(profile.skills).toEqual([]);
    expect(buildDecision(rows, profile, { ...options, selectedSkills: [skills[0]] }).customPlan).toBe(false);
    expect(buildDecision(rows, profile, { ...options, selectedSkills: ['Unknown'] }).customPlan).toBe(false);
  });
});
