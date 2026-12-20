import { describe, expect, it } from 'vitest';
import { compareLearningBudgets, recommendSkills } from '../src/lib/matching.js';

const posting = (id, skills, location = 'India', required = skills) => ({
  id, skills, location, skillEvidence: Object.fromEntries(required.map(skill => [skill, 'required']))
});

// Independent exhaustive oracle for the controlled India/US fixture domain.
function oracle(jobs, base, options, costs, budget, mode) {
  const eligible = jobs.filter(job => job.location === 'India').map(job =>
    mode === 'required' ? job.skills.filter(skill => job.skillEvidence[skill] === 'required') : job.skills
  ).filter(skills => skills.length);
  const before = eligible.filter(skills => skills.every(skill => base.includes(skill))).length;
  let best = { unlocked: 0, hours: 0 };
  function visit(index, selected, hours) {
    if (hours > budget) return;
    if (index === options.length) {
      const known = new Set([...base, ...selected]);
      const unlocked = eligible.filter(skills => skills.every(skill => known.has(skill))).length - before;
      if (unlocked > best.unlocked || (unlocked === best.unlocked && hours < best.hours)) best = { unlocked, hours };
      return;
    }
    visit(index + 1, selected, hours);
    visit(index + 1, [...selected, options[index]], hours + costs[options[index]]);
  }
  visit(0, [], 0);
  return best;
}

describe('learning budget comparison', () => {
  it('shows complementary skills and overlapping leave-one-out contributions', () => {
    const jobs = [posting('a', ['React', 'SQL']), posting('b', ['SQL']), posting('c', ['Docker'], 'United States')];
    const plans = compareLearningBudgets(jobs, [], 'India', 20, { React: 10, SQL: 10 }, ['React', 'SQL'], 'required');
    expect(plans.map(plan => plan.hoursAvailable)).toEqual([10, 20, 40]);
    expect(plans[0]).toMatchObject({ skills: ['SQL'], unlocked: 1, hours: 10 });
    expect(plans[1].unlocked).toBe(2);
    expect(plans[1].contributions).toEqual(expect.arrayContaining([
      { skill: 'React', postingsLost: 1 }, { skill: 'SQL', postingsLost: 2 }
    ]));
  });

  it('deduplicates zero and capped budgets', () => {
    expect(compareLearningBudgets([], [], 'India', 0, {}, [])).toHaveLength(1);
    expect(compareLearningBudgets([], [], 'India', 1000, {}, []).map(p => p.hoursAvailable)).toEqual([500, 1000]);
  });

  it('matches an independent exhaustive oracle on deterministic generated cases', () => {
    let seed = 137;
    const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const skills = ['React', 'SQL', 'Docker', 'Python', 'AWS'];
    for (let trial = 0; trial < 100; trial++) {
      const base = skills.filter(() => random() < 0.25);
      const options = skills.filter(skill => !base.includes(skill));
      const costs = Object.fromEntries(options.map(skill => [skill, 1 + Math.floor(random() * 5)]));
      const jobs = Array.from({ length: 8 }, (_, i) => {
        const mentions = skills.filter(() => random() < 0.5);
        return posting(String(i), mentions, random() < 0.8 ? 'India' : 'United States', mentions.filter(() => random() < 0.6));
      });
      const budget = Math.floor(random() * 13);
      for (const mode of ['required', 'mentions']) {
        const expected = oracle(jobs, base, options, costs, budget, mode);
        const actual = recommendSkills(jobs, base, 'India', budget, costs, options, mode);
        expect({ unlocked: actual.unlocked, hours: actual.hours }, 'trial ' + trial + ' / ' + mode).toEqual(expected);
        const plans = compareLearningBudgets(jobs, base, 'India', budget, costs, options, mode);
        for (let i = 1; i < plans.length; i++) expect(plans[i].unlocked).toBeGreaterThanOrEqual(plans[i - 1].unlocked);
      }
    }
  });
});
