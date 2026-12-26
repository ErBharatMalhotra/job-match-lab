import { describe, expect, it } from 'vitest';
import { skillNextStep } from '../src/lib/skill-next-step.js';

const now = Date.parse('2026-12-26T12:00:00Z');
const job = (id, skills, extra = {}) => ({ id, skills, location:'India',
  lastSeenAt:'2026-12-26T10:00:00Z', ...extra });

describe('skill next step', () => {
  it('links a specific exercise to recent supported listings without changing the profile', () => {
    const profile = { country:'India', skills:['Python'] };
    const result = skillNextStep([job('a',['SQL']), job('a',['SQL']),
      job('b',['SQL'], { location:'Canada' }), job('c',['SQL'], { feedState:'source_unavailable' })],
    profile, 'SQL', now);
    expect(result.matches.map(j => j.id)).toEqual(['a']);
    expect(result.exercise.prompt).toContain('query');
    expect(profile.skills).toEqual(['Python']);
  });
  it('uses guided exercises or a clearly generic fallback and abstains without evidence', () => {
    const jobs = [job('a',['Python','Excel'])], profile = { country:'India', skills:[] };
    expect(skillNextStep(jobs, profile, 'Python', now).exercise.guidedId).toBe('guide:python');
    expect(skillNextStep(jobs, profile, 'Excel', now).exercise.guidedId).toBe('guide:excel');
    expect(skillNextStep([job('b',['Statistics'])], profile, 'Statistics', now).exercise.prompt).toContain('Statistics');
    expect(skillNextStep(jobs, profile, 'SQL', now)).toBeNull();
    expect(skillNextStep(jobs, profile, '', now)).toBeNull();
  });
});
