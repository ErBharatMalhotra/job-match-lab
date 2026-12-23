import { describe, expect, it } from 'vitest';
import { skillGapAction } from '../src/lib/skill-gap-action.js';
import { GUIDED_PRACTICE, guidedTask } from '../src/lib/guided-practice.js';

const job = (id, skills, location = 'India', evidence = {}) => ({ id, skills, location,
  skillEvidence:Object.fromEntries(skills.map(skill => [skill, evidence[skill] || 'required'])) });

describe('partial skill actions', () => {
  it('separates complete and partial gains, ranks next skills and preserves inputs', () => {
    const jobs = [job('a', ['SQL', 'JavaScript']), job('b', ['SQL', 'JavaScript', 'Git']),
      job('c', ['SQL']), job('d', ['Python', 'SQL']), job('a', ['SQL', 'JavaScript'])];
    const original = structuredClone(jobs);
    const result = skillGapAction(jobs, ['Python'], ['SQL'], 'India');
    expect(result.complete.map(row => row.job.id)).toEqual(['c', 'd']);
    expect(result.partial.map(row => row.job.id)).toEqual(['a', 'b']);
    expect(result.partial[0]).toMatchObject({ before:['SQL', 'JavaScript'], remaining:['JavaScript'] });
    expect(result.recommendations).toEqual([
      { skill:'JavaScript', postings:2, completes:1, taskId:'unique-ids' },
      { skill:'Git', postings:1, completes:0, taskId:null }
    ]);
    expect(jobs).toEqual(original);
  });
  it('excludes unknown and restricted locations, unclear cues and unchanged postings', () => {
    const jobs = [job('unknown', ['SQL', 'Git'], 'Remote'), job('restricted', ['SQL', 'Git'], 'United States'),
      job('mention', ['SQL', 'Git'], 'India', { SQL:'mentioned' }), job('unchanged', ['Git'])];
    expect(skillGapAction(jobs, [], ['SQL'], 'India').partial).toEqual([]);
    expect(skillGapAction(jobs, [], ['SQL'], 'India', 'mentions').partial.map(row => row.job.id)).toEqual(['mention']);
    expect(skillGapAction(jobs, ['SQL'], ['SQL'], 'India', 'mentions').recommendations).toEqual([]);
  });
  it('links only explicitly supported exercises and handles multiple remaining skills', () => {
    const result = skillGapAction([job('a', ['Python', 'SQL', 'JavaScript'])], [], ['Python'], 'India');
    expect(result.recommendations.map(row => [row.skill, row.completes, row.taskId])).toEqual([
      ['JavaScript', 0, 'unique-ids'], ['SQL', 0, 'ticket-counts']
    ]);
  });
  it('links guided exercises by skill and keeps unsupported skills unlinked', () => {
    const result = skillGapAction([job('a', ['SQL', 'Python', 'Excel', 'Git'])], [], ['SQL'], 'India');
    expect(result.recommendations.map(row => [row.skill, row.taskId])).toEqual([
      ['Excel', 'guide:excel'], ['Git', null], ['Python', 'guide:python']
    ]);
    expect(new Set(GUIDED_PRACTICE.map(task => task.id)).size).toBe(GUIDED_PRACTICE.length);
    for (const task of GUIDED_PRACTICE) {
      expect(guidedTask(task.id)).toBe(task);
      expect(task.checklist.length).toBeGreaterThan(0);
    }
    expect(guidedTask('unknown')).toBeUndefined();
  });
});
