import { describe, expect, it } from 'vitest';
import { COUNTRIES, normalizeScenarios, scenarioDefaults } from '../src/lib/scenarios.js';
import { COUNTRY_POINTS, globeData } from '../src/lib/career-visual-data.js';
import { locationStatus, simulate } from '../src/lib/matching.js';
import { parseResumeProfile } from '../src/lib/resume-profile.js';

describe('supported country workspace', () => {
  it('provides a globe position and explicit location matching for every selectable country', () => {
    expect(COUNTRIES).toHaveLength(24);
    expect(new Set(COUNTRIES).size).toBe(COUNTRIES.length);
    for (const country of COUNTRIES) {
      expect(COUNTRY_POINTS[country]).toHaveLength(2);
      expect(COUNTRY_POINTS[country][0]).toBeGreaterThanOrEqual(-90);
      expect(COUNTRY_POINTS[country][0]).toBeLessThanOrEqual(90);
      expect(COUNTRY_POINTS[country][1]).toBeGreaterThanOrEqual(-180);
      expect(COUNTRY_POINTS[country][1]).toBeLessThanOrEqual(180);
      expect(locationStatus(country, country)).toBe('supported');
      expect(locationStatus('Worldwide except ' + country, country)).toBe('restricted');
    }
  });

  it('carries newly selectable countries through simulation, scenarios and resume import', () => {
    const now = Date.parse('2026-12-20T12:00:00Z');
    const job = { id:'a', location:'Singapore', skills:['SQL'], skillEvidence:{ SQL:'required' },
      lastSeenAt:'2026-12-20T11:00:00Z', feedState:'seen' };
    expect(simulate([job], [], ['SQL'], 'Singapore', 'required').unlocked).toEqual([job]);
    expect(globeData([job], now).nodes.find(n => n.id === 'Singapore').count).toBe(1);
    const defaults = scenarioDefaults({}, 'Singapore');
    expect(defaults[0].country).toBe('Singapore');
    expect(normalizeScenarios(defaults, defaults)[0].country).toBe('Singapore');
    expect(parseResumeProfile('Jordan Lee\nData Analyst\nSingapore\nSkills\nSQL').country).toBe('Singapore');
    expect(locationStatus('Indianapolis, IN, United States', 'India')).not.toBe('supported');
  });
});
