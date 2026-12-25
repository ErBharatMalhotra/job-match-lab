import { describe, expect, it } from 'vitest';
import { buildDecision, buildBudgetFrontier, buildSkillHourStability, decisionSettings } from '../src/lib/decision.js';
import { SKILLS } from '../src/lib/matching.js';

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
  it('uses stable mask order when coverage and hours tie', () => {
    const rows = [job('a', ['Docker', 'Excel']), job('b', ['Docker', 'Excel']),
      job('c', ['SQL']), job('d', ['SQL'])];
    const result = buildDecision(rows, { country: 'India', skills: [] },
      { now, budget: 2, costs: { Docker: 1, Excel: 1, SQL: 2 } });
    expect(result.newly).toHaveLength(2);
    expect(result.hours).toBe(2);
    expect(result.selected).toEqual(['Docker', 'Excel']);
  });
  it('keeps the next step fixed while a larger budget can select a different plan', () => {
    const rows = [...Array.from({ length: 2 }, (_, i) => job('s' + i, ['SQL'])),
      ...Array.from({ length: 3 }, (_, i) => job('p' + i, ['Python']))];
    const options = { now, costs: { SQL: 4, Python: 5 } };
    const initial = buildDecision(rows, profile, { ...options, budget: 4 });
    expect(initial.selected).toEqual(['SQL']);
    expect(initial.nextStep).toMatchObject({ skills: ['Python'], extra: 5 });
    expect(buildDecision(rows, profile, { ...options, budget: 5 }).selected).toEqual(['Python']);
  });
  it('limits minimum-hour tie breaks to the candidate pool', () => {
    const skills = SKILLS.slice(0, 17).sort((a, b) => a.localeCompare(b));
    const costs = Object.fromEntries(skills.map((skill, i) => [skill, i === 0 ? 2 : i === 16 ? 1 : 1000]));
    const result = buildDecision(skills.map((skill, i) => job(String(i), [skill])), { country: 'India', skills: [] }, { now, budget: 2, costs });
    expect(result.newly).toHaveLength(1);
    expect(result.hours).toBe(2);
    expect(costs[skills[16]]).toBe(1);
    expect(result.candidates.some(c => c.skill === skills[16])).toBe(false);
  });
  it('explains when the cheapest extension adds coverage without improving source resilience', () => {
    const rows = [
      ...Array.from({ length: 5 }, (_, i) => job('a' + i, ['SQL'], { source: 'A' })),
      ...Array.from({ length: 2 }, (_, i) => job('b' + i, ['SQL'], { source: 'B' })),
      ...Array.from({ length: 2 }, (_, i) => job('c' + i, ['SQL'], { source: 'C' })),
      job('extra', ['Python'], { source: 'A' })
    ];
    const result = buildDecision(rows, profile, { now, budget: 10, costs: { SQL: 10, Python: 1 }, goal: 'resilient' });
    expect(result.selected).toEqual(['SQL']);
    expect(result.nextStep).toMatchObject({ skills: ['Python'], impact: {
      additional: 1, remainingWithoutLargest: 4, resilienceChange: 0
    } });
  });
  it('finds the first whole-hour change and lists gained and lost postings', () => {
    const rows = [...Array.from({ length: 3 }, (_, i) => job('s' + i, ['SQL'])),
      ...Array.from({ length: 2 }, (_, i) => job('p' + i, ['Python']))];
    const result = buildSkillHourStability(rows, profile, { now, budget: 20 }, 'SQL');
    expect(result.nearestChange).toBe(21);
    expect(result.ranges.map(r => [r.min, r.max, r.skills, r.gained, r.lost])).toEqual([
      [1, 20, ['SQL'], 0, 0], [21, 1000, ['Python'], 2, 3]
    ]);
    expect(result.ranges[1].lostExamples).toHaveLength(3);
    expect(buildSkillHourStability(rows, profile, { now }, 'Git')).toBeNull();
  });
  it('matches the planner at every whole-hour estimate for both goals with fractional costs', () => {
    const rows = [
      job('a', ['SQL'], { source: 'A' }), job('b', ['SQL', 'Python'], { source: 'B' }),
      job('c', ['Python'], { source: 'C' }), job('d', ['Git'], { source: 'B' }),
      job('e', ['SQL', 'Git'], { source: 'C' })
    ];
    const costs = { SQL: 12.25, Python: 10.5, Git: 8.75 };
    for (const goal of ['coverage', 'resilient']) {
      const options = { now, budget: 22.5, costs, goal };
      const stability = buildSkillHourStability(rows, profile, options, 'SQL');
      for (let hours = 1; hours <= 1000; hours++) {
        const plan = buildDecision(rows, profile, { ...options, costs: { ...costs, SQL: hours } });
        const range = stability.ranges.find(r => hours >= r.min && hours <= r.max);
        expect(range.skills).toEqual(plan.selected);
        expect(range.covered).toBe(plan.newly.length);
      }
    }
  });
  it('can retain coverage across providers and explains the coverage trade-off', () => {
    const rows = [
      ...Array.from({ length: 5 }, (_, i) => job('a' + i, ['SQL'], { source: 'A' })),
      ...Array.from({ length: 2 }, (_, i) => job('b' + i, ['Python'], { source: 'B' })),
      ...Array.from({ length: 2 }, (_, i) => job('c' + i, ['Python'], { source: 'C' }))
    ];
    const normal = buildDecision(rows, profile, { now, budget: 20 });
    const resilient = buildDecision(rows, profile, { now, budget: 20, goal: 'resilient' });
    expect(normal.selected).toEqual(['SQL']);
    expect(normal.sourceSensitivity.remainingWithoutLargest).toBe(0);
    expect(resilient.selected).toEqual(['Python']);
    expect(resilient.sourceSensitivity).toMatchObject({ goal: 'resilient', assessable: true,
      largestSourceLoss: 2, remainingWithoutLargest: 2 });
    expect(resilient.optimality).toMatchObject({ lowerBound: 4, upperBound: 5, coverageProven: false });
    expect(buildDecision(rows.slice(0, 5), profile, { now, budget: 20, goal: 'resilient' })
      .sourceSensitivity).toMatchObject({ goal: 'coverage', assessable: false });
    expect(buildDecision([...rows, job('unknown', ['Git'])], profile, { now, budget: 20, goal: 'resilient' })
      .sourceSensitivity).toMatchObject({ goal: 'coverage', unknownSource: 1 });
  });
  it('matches exhaustive source-resilience objectives on small generated cases', () => {
    const skills = ['SQL', 'Python', 'Git', 'Docker', 'Excel'];
    for (let seed = 1; seed <= 25; seed++) {
      const rows = Array.from({ length: 15 }, (_, i) => job(String(i),
        skills.filter((_, k) => ((seed * (i + 3) + i * 7 + k * 11) >> (k % 3)) % 3 === 0),
        { source: ['A', 'B', 'C'][i % 3] }));
      const costs = Object.fromEntries(skills.map((skill, i) => [skill, 1 + (seed + i * 3) % 5]));
      const budget = seed % 12;
      const result = buildDecision(rows, { country: 'India', skills: [] }, { now, budget, costs, goal: 'resilient' });
      let best = { floor: 0, count: 0, hours: 0 };
      for (let mask = 0; mask < 2 ** skills.length; mask++) {
        const selected = skills.filter((_, i) => mask & (1 << i));
        const hours = selected.reduce((sum, s) => sum + costs[s], 0);
        if (hours > budget) continue;
        const covered = rows.filter(r => r.skills.length && r.skills.every(s => selected.includes(s)));
        const largest = Math.max(...['A', 'B', 'C'].map(source => covered.filter(r => r.source === source).length));
        const floor = covered.length - largest, count = covered.length;
        if (floor > best.floor || (floor === best.floor && (count > best.count || (count === best.count && hours < best.hours))))
          best = { floor, count, hours };
      }
      expect(result.newly.length).toBe(best.count);
      expect(result.hours).toBe(best.hours);
      expect(result.sourceSensitivity.remainingWithoutLargest).toBe(best.floor);
    }
  });
  it('treats a cleared budget as zero immediately', () => {
    const result = buildDecision([job('a', ['SQL'])], profile, { now, budget: '' });
    expect(result.budget).toBe(0);
    expect(result.newly).toHaveLength(0);
    expect(decisionSettings({ budget: '' }).budget).toBe(0);
  });
  it('compares greedy strategies on the same budget and exposes differing listings', () => {
    const rows = [job('a', ['SQL', 'Python']), job('b', ['SQL', 'Python']),
      job('c', ['SQL', 'Python']), job('d', ['Git']), job('e', ['Git'])];
    const result = buildDecision(rows, profile, { now, budget: 20 });
    expect(result.selected).toEqual(['Git']);
    expect(result.strategyComparisons.frequency).toMatchObject({ covered: 0, hours: 20,
      plannerOnly: [{ id: 'd' }, { id: 'e' }], baselineOnly: [] });
    expect(result.strategyComparisons.cheapest.covered).toBe(0);
    const priced = buildDecision(rows, profile, { now, budget: 10, costs: { SQL: 50, Python: 50, Git: 10 } });
    expect(priced.strategyComparisons.cheapest).toMatchObject({ skills: ['Git'], hours: 10, covered: 2 });
  });
  it('reports source sensitivity for an adoptable strategy under the same scope', () => {
    const rows = [job('a', ['SQL'], { source:'A' }), job('b', ['SQL'], { source:'A' }),
      job('c', ['Python'], { source:'B' }), job('d', ['Python'], { source:'C' })];
    const options = { now, budget:20, goal:'resilient' };
    const result = buildDecision(rows, profile, options);
    for (const comparison of Object.values(result.strategyComparisons)) {
      const adopted = buildDecision(rows, profile, { ...options, selectedSkills:comparison.skills });
      expect(adopted.newly).toHaveLength(comparison.covered);
      expect(adopted.hours).toBe(comparison.hours);
      expect(adopted.sourceSensitivity.remainingWithoutLargest).toBe(comparison.remainingWithoutLargest);
    }
    expect(buildDecision([job('unknown', ['SQL'])], profile, options)
      .strategyComparisons.frequency.remainingWithoutLargest).toBeNull();
  });
  it('compares fractional costs and budgets without a tolerance that changes the result', () => {
    const rows = [job('a', ['Docker']), job('b', ['SQL'])];
    const result = buildDecision(rows, profile, { now, budget: 2, costs: { Docker: 1.0000000005, SQL: 1 } });
    expect(result.selected).toEqual(['SQL']);
    const tight = buildDecision([rows[0]], profile, { now, budget: 1, costs: { Docker: 1.0000000005 } });
    expect(tight.newly).toHaveLength(0);
    expect(tight.optimality.upperBound).toBe(0);
    expect(tight.nextStep.extra).toBe(0.0000000005);
    const decimal = buildDecision([job('c', ['SQL', 'Python'])], profile,
      { now, budget: 2.4, costs: { SQL: 1.1, Python: 1.3 } });
    expect(decimal.hours).toBe(2.4);
    expect(decimal.newly).toHaveLength(1);
  });
  it('labels an extension beyond the configurable budget limit', () => {
    const rows = [job('a', ['SQL']), job('b', ['SQL']), job('c', ['Python'])];
    const result = buildDecision(rows, profile, { now, budget: 1000, costs: { SQL: 999, Python: 2 } });
    expect(result.nextStep).toMatchObject({ cost: 2, extra: 1, exceedsBudgetLimit: true });
  });
  it('matches exhaustive extension costs across all budgets with overlapping gaps', () => {
    const pool = ['SQL', 'Python', 'Git', 'Docker'];
    const costs = { SQL: 2, Python: 3, Git: 4, Docker: 7 };
    const subsets = pool.reduce((sets, s) => sets.concat(sets.map(a => [...a, s])), [[]]);
    const rows = [['SQL','Git'], ['SQL','Docker'], ['Python'], ['Git','Docker','Python']];
    for (let budget = 0; budget <= 16; budget++) {
      const result = buildDecision(rows.map((skills,i) => job(String(i), skills)), profile, {now, budget, costs});
      const covered = extra => rows.filter(row => row.every(s => result.selected.includes(s) || extra.includes(s))).length;
      const possible = subsets.filter(extra => covered(extra) > covered([]));
      const minimum = Math.min(...possible.map(extra => extra.reduce((h,s) => h + costs[s], 0)));
      expect(result.nextStep?.cost ?? Infinity).toBe(minimum);
      if (result.nextStep) expect(covered(result.nextStep.skills)).toBeGreaterThan(covered([]));
    }
  });
  it('reports a valid global coverage bound when the candidate pool omits affordable skills', () => {
    const skills = SKILLS.slice(0, 17);
    const rows = skills.flatMap((skill, i) => Array.from({ length: i < 16 ? 2 : 1 }, (_, n) => job(i + ':' + n, [skill])));
    const costs = Object.fromEntries(skills.map((skill, i) => [skill, i < 16 ? 1000 : 1]));
    const result = buildDecision(rows, { country: 'India', skills: [] }, { now, budget: 1, costs });
    expect(result.candidates).toHaveLength(16);
    expect(result.newly).toHaveLength(0);
    expect(result.optimality).toMatchObject({ lowerBound: 0, upperBound: 1, coverageProven: false });
    expect(result.nextStep).toMatchObject({ skills: [skills[16]], cost: 1, extra: 0, outsidePool: true });
  });
  it('uses spare hours and only charges for remaining skills on supported postings', () => {
    const sample = [job('one', ['SQL']), job('two', ['SQL','Python']), job('foreign', ['Git'], {location:'US'})];
    const options = { now, budget: 6, costs: {SQL: 4, Python: 5, Git: 1} };
    expect(buildDecision(sample, profile, options).nextStep).toMatchObject({
      job: {id: 'two'}, skills: ['Python'], cost: 5, extra: 3
    });
    expect(buildDecision(sample, profile, {...options, budget: 9}).nextStep).toBeNull();
  });
  it('shows gained and lost listings when a larger budget changes the best plan', () => {
    const rows = [job('a', ['SQL']), job('b', ['SQL']), job('c', ['Python']),
      job('d', ['Python']), job('e', ['Python'])];
    const frontier = buildBudgetFrontier(rows, { country: 'India', skills: [] },
      { now, costs: { SQL: 2, Python: 3 } }, [3, 0, 2, 2]);
    expect(frontier.map(r => r.budget)).toEqual([0, 2, 3]);
    expect(frontier[2]).toMatchObject({ gained: 3, lost: 2, extraBudget: 1 });
    expect(frontier[2].lostJobs.map(j => j.id)).toEqual(['a', 'b']);
    expect(frontier[2].decision.optimality.coverageProven).toBe(true);
  });
  it('bounds the global optimum against an independent 17-skill enumeration', () => {
    const skills = SKILLS.slice(0, 17);
    const rows = skills.map((skill, i) => job(String(i), [skill, skills[(i + 3) % 17]]));
    const costs = Object.fromEntries(skills.map((skill, i) => [skill, 1 + i % 4]));
    const result = buildDecision(rows, { country: 'India', skills: [] }, { now, budget: 8, costs });
    let optimum = 0;
    for (let mask = 0; mask < 2 ** skills.length; mask++) {
      let hours = 0;
      for (let i = 0; i < skills.length; i++) if (mask & (1 << i)) hours += costs[skills[i]];
      if (hours > 8) continue;
      const count = rows.filter(row => row.skills.every(s => mask & (1 << skills.indexOf(s)))).length;
      optimum = Math.max(optimum, count);
    }
    expect(result.newly.length).toBeLessThanOrEqual(optimum);
    expect(result.optimality.upperBound).toBeGreaterThanOrEqual(optimum);
    if (result.optimality.coverageProven) expect(result.newly.length).toBe(optimum);
  });
  it('normalizes persisted settings and discards unknown skills and fields', () => {
    expect(decisionSettings({ field: 'invalid', query: 'x'.repeat(150), budget: 9000,
      costs: { SQL: 0, Python: 9000, invalid: 1 } })).toEqual({
      field: 'all', query: 'x'.repeat(120), basis: 'required', goal: 'coverage', budget: 1000, costs: { SQL: 1, Python: 1000 }, upperCosts: {}
    });
    expect(decisionSettings(null)).toEqual({ field: 'all', query: '', basis: 'required', goal: 'coverage', budget: 40, costs: {}, upperCosts: {} });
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
