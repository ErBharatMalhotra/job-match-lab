import { describe, expect, it } from 'vitest';
import { compareScenarios, normalizeScenarios, scenarioDefaults } from '../src/lib/scenarios.js';

const now = Date.parse('2026-12-20T12:00:00Z');
const make = (id, location, skills, title = 'Data Analyst') => ({
  id, title, field: 'Technology', location, skills, feedState: 'seen', lastSeenAt: new Date(now).toISOString(),
  skillEvidence: Object.fromEntries(skills.map(s => [s, 'required']))
});
const jobs = [make('a', 'India', ['SQL']), make('b', 'India', ['SQL', 'Python']),
  make('c', 'United States', ['SQL']), make('d', 'Remote', ['SQL']), make('e', 'India', ['Excel'], 'Accountant')];
const profile = { country: 'India', skills: ['SQL'] };
describe('opportunity scenarios', () => {
  it('normalizes persisted inputs and limits budgets and title length', () => {
    const defaults = scenarioDefaults({ field: 'Technology', query: 'Data' }, 'India');
    expect(defaults.map(s => s.hours)).toEqual([0, 10, 40]);
    expect(normalizeScenarios(null, defaults)).toEqual(defaults);
    const result = normalizeScenarios([{ country: 'invalid', field: 'invalid', hours: 5000, query: 'x'.repeat(200) },
      { hours: -1 }, { hours: '' }], defaults);
    expect(result[0]).toEqual({ country: 'India', field: 'all', hours: 1000, query: 'x'.repeat(120) });
    expect(result[1].hours).toBe(0);
    expect(result[2].hours).toBe('');
  });
  it('compares independent scopes and budgets without changing the profile', () => {
    const scenarios = [
      { country: 'India', field: 'all', query: 'Data', hours: 0 },
      { country: 'India', field: 'all', query: 'Data', hours: 10 },
      { country: 'United States', field: 'all', query: 'Data', hours: 10 }
    ];
    const results = compareScenarios(jobs, profile, scenarios, { now, costs: { Python: 10 } });
    expect(results[0].decision.apply.map(j => j.id)).toEqual(['a']);
    expect(results[1].decision.newly.map(j => j.id)).toEqual(['b']);
    expect(results[1].outsideBaseline).toBe(1);
    expect(results[2].decision.apply.map(j => j.id)).toEqual(['c']);
    expect(results[2].outsideBaseline).toBe(1);
    expect(profile.skills).toEqual(['SQL']);
  });
  it('treats an empty budget as zero', () => {
    const result = compareScenarios(jobs, profile, [{ country: 'India', field: 'all', query: 'Data', hours: '' }], { now });
    expect(result[0].decision.budget).toBe(0);
  });
});
