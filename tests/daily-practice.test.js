import { describe, expect, it } from 'vitest';
import { dailyPractice, practiceResumeBullet } from '../src/lib/daily-practice.js';

describe('daily practice', () => {
  const job = { id:'job:1', title:'Data analyst', company:'Example', url:'https://example.com' };
  const fallback = { prompt:'Try a task.', check:'Check the result.' };
  it('connects an original task and checklist to a listing without claiming employer authorship', () => {
    const task = dailyPractice('SQL', job, fallback);
    expect(task.jobId).toBe(job.id);
    expect(task.prompt).toContain('orders');
    expect(task.checklist).toHaveLength(3);
    expect(dailyPractice('Unknown skill', job, fallback).specific).toBe(false);
    expect(dailyPractice('SQL', null, fallback)).toBeNull();
  });
  it('requires a user-written summary and labels it as self-directed', () => {
    const task = dailyPractice('SQL', job, fallback);
    expect(practiceResumeBullet(task, '')).toBeNull();
    expect(practiceResumeBullet(task, 'x'.repeat(241))).toBeNull();
    expect(practiceResumeBullet(task, 'Checked grouped totals on fictional orders.')).toBe('Self-directed practice · SQL: Checked grouped totals on fictional orders.');
  });
});
