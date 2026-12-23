import { describe, expect, it } from 'vitest';
import { planEvidence } from '../src/lib/plan-evidence.js';

const profile = { skills: ['React'] };
const listing = (id, skills, evidence = {}) => ({ id, skills,
  skillEvidence: evidence, url: 'https://example.com/jobs/' + id });

describe('plan evidence', () => {
  it('explains only newly covered cues using hypothetical additions', () => {
    const jobs = [listing('a', ['React']), listing('b', ['React', 'SQL']),
      listing('c', ['Python', 'Git']), listing('d', ['Python'])];
    const rows = planEvidence(jobs, profile, ['SQL', 'Python'], 'mentions');
    expect(rows.map(row => row.job.id)).toEqual(['b', 'd']);
    expect(rows[0].missing).toEqual(['SQL']);
    expect(profile.skills).toEqual(['React']);
  });
  it('respects required cues and omits listings without them', () => {
    const jobs = [listing('a', ['SQL', 'Python'], { SQL: 'required', Python: 'preferred' }),
      listing('b', ['SQL'], { SQL: 'preferred' })];
    const rows = planEvidence(jobs, profile, ['SQL'], 'required');
    expect(rows).toHaveLength(1);
    expect(rows[0].cues).toEqual(['SQL']);
    expect(rows[0].missing).toEqual(['SQL']);
  });
  it('limits examples and suppresses unsafe links', () => {
    const jobs = [listing('b', ['SQL']), { ...listing('a', ['SQL']), url: 'javascript:alert(1)' }];
    const rows = planEvidence(jobs, profile, ['SQL'], 'mentions', 1);
    expect(rows).toHaveLength(1);
    expect(rows[0].job.id).toBe('a');
    expect(rows[0].url).toBe('');
    expect(planEvidence([], profile, [], 'required')).toEqual([]);
  });
  it('prefers an existing skill overlap and avoids repeating the same gap', () => {
    const jobs = [listing('a', ['SQL']), listing('b', ['React', 'SQL']),
      listing('c', ['React', 'Python'])];
    expect(planEvidence(jobs, profile, ['SQL', 'Python'], 'mentions').map(row => row.job.id))
      .toEqual(['b', 'c']);
  });
});
