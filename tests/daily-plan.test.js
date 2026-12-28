import { describe, expect, it } from 'vitest';
import { dailyPlan } from '../src/lib/daily-plan.js';

const now = Date.parse('2026-12-26T12:00:00Z');
const profile = { country:'India', field:'Technology', skills:['SQL'], bullets:['Built SQL reports.'] };
const job = (id, skills, extra = {}) => ({ id, title:'Data analyst ' + id, company:'Example', field:'Technology',
  url:'https://example.com/' + id, source:'Example feed', location:'India', skills,
  skillEvidence:Object.fromEntries(skills.map(s => [s,'required'])), lastSeenAt:'2026-12-26T10:00:00Z', ...extra });

describe('daily work plan', () => {
  it('links a bounded shortlist and practice to actual required cues', () => {
    const jobs = [job('a',['SQL','Python']), job('b',['SQL','Python']), job('c',['SQL']), job('d',['SQL'])];
    const result = dailyPlan(jobs, profile, { now, minutes:30 });
    expect(result.shortlist).toHaveLength(3);
    expect(result.practice?.skill).toBe('Python');
    expect(result.estimatedMinutes).toBe(30);
    expect(result.shortlist[0].demonstrated).toContain('SQL');
    expect(profile.skills).toEqual(['SQL']);
  });
  it('excludes stale, unsupported, unsafe, duplicate and already applied listings', () => {
    const a = job('a',['SQL']);
    const jobs = [a, { ...a, id:'alternate' }, job('b',['SQL'],{ location:'Canada' }),
      job('c',['SQL'],{ feedState:'source_unavailable' }), job('d',['SQL'],{ url:'javascript:alert(1)' }), job('e',['SQL'])];
    const result = dailyPlan(jobs, profile, { now, saved:{ e:{ status:'Applied', job:jobs[5] } } });
    expect(result.shortlist.map(row => row.job.id)).toEqual(['a']);
  });
  it('does not invent practice from optional cues or exceed the time budget', () => {
    const result = dailyPlan([job('a',['SQL','Python'],{ skillEvidence:{ SQL:'required', Python:'optional' } })], profile, { now, minutes:15 });
    expect(result.practice).toBeNull();
    expect(result.estimatedMinutes).toBeLessThanOrEqual(15);
    expect(dailyPlan([],profile,{now}).shortlist).toEqual([]);
  });
});
