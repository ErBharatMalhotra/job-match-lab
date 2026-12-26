import { JOB_FIELDS } from './fields.js';
import { buildDecision } from './decision.js';

export const COUNTRIES = ['India', 'United States', 'United Kingdom', 'Canada', 'Germany', 'Australia', 'France', 'Brazil', 'Japan',
  'Belarus', 'Colombia', 'Estonia', 'Ireland', 'Italy', 'Mexico', 'Netherlands', 'New Zealand', 'Pakistan', 'Panama',
  'Poland', 'Portugal', 'Singapore', 'Slovakia', 'Spain'];

export function scenarioDefaults(settings, country) {
  return [0, 10, 40].map(hours => ({
    country: COUNTRIES.includes(country) ? country : 'India',
    field: JOB_FIELDS.includes(settings.field) ? settings.field : 'all',
    query: settings.query || '', hours
  }));
}

export function normalizeScenarios(value, fallback) {
  if (!Array.isArray(value) || value.length !== 3) return fallback;
  return value.map((row, index) => ({
    country: COUNTRIES.includes(row?.country) ? row.country : fallback[index].country,
    field: JOB_FIELDS.includes(row?.field) ? row.field : 'all',
    query: typeof row?.query === 'string' ? row.query.slice(0, 120) : '',
    hours: row?.hours === '' ? '' : Math.max(0, Math.min(1000, Number.isFinite(Number(row?.hours)) ? Number(row.hours) : 0))
  }));
}

export function compareScenarios(jobs, profile, scenarios, options) {
  const results = scenarios.map(scenario => ({
    scenario,
    decision: buildDecision(jobs, { ...profile, country: scenario.country }, {
      ...options, field: scenario.field, query: scenario.query, budget: Number(scenario.hours) || 0
    })
  }));
  const baseline = new Set(results[0] ? [...results[0].decision.apply, ...results[0].decision.newly].map(j => j.id) : []);
  return results.map((result, index) => ({
    ...result,
    outsideBaseline: index === 0 ? 0 : [...result.decision.apply, ...result.decision.newly].filter(j => !baseline.has(j.id)).length
  }));
}
