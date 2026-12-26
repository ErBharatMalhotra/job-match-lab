import { describe, expect, it } from 'vitest';
import { assistedScenario, firstSteps } from '../src/lib/first-steps.js';

const now = Date.parse('2026-12-26T12:00:00Z');
const job = (id, skills, extra = {}) => ({ id, skills, location:'India', lastSeenAt:'2026-12-26T10:00:00Z', ...extra });
describe('first steps', () => {
  it('counts only recent supported unique listings with detected mentions', () => {
    const result = firstSteps([job('a', ['SQL']), job('b', ['SQL','Python']), job('c', ['SQL','Python']),
      job('c', ['SQL','Python']), job('d', ['SQL'], { location:'Canada' }),
      job('e', [], {}), job('f', ['SQL'], { feedState:'source_unavailable' })], { country:'India', skills:['SQL'] }, now);
    expect(result.comparable).toBe(3);
    expect(result.covered).toBe(1);
    expect(result.suggestion.skill).toBe('Python');
    expect(result.suggestion.jobs.map(j => j.id)).toEqual(['b','c']);
  });
  it('does not suggest a skill when multiple missing mentions are needed', () => {
    expect(firstSteps([job('a', ['SQL','Python'])], { country:'India', skills:[] }, now).suggestion).toBeNull();
  });
  it('breaks equal counts deterministically', () => {
    expect(firstSteps([job('a', ['SQL']), job('b', ['Python'])], { country:'India', skills:[] }, now).suggestion.skill).toBe('Python');
  });
  it('keeps hypothetical assistance separate from confirmed coverage', () => {
    const jobs = [job('a', ['SQL','Python']), job('b', ['Python','Git']), job('c', ['SQL'])];
    const profile = { country:'India', skills:['SQL'] };
    expect(assistedScenario(jobs, profile, 'Python', now)).toEqual({ mentions:2, withAssistance:1 });
    expect(firstSteps(jobs, profile, now).covered).toBe(1);
    expect(profile.skills).toEqual(['SQL']);
  });
});
