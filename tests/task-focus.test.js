import { describe, expect, it } from 'vitest';
import { TASK_ROLES, taskFocusEvidence } from '../src/lib/task-focus.js';
import { SKILLS } from '../src/lib/matching.js';

const now = Date.parse('2026-12-26T12:00:00Z');
const job = (id, skills, extra = {}) => ({ id, title:'Data Analyst', location:'India', skills,
  lastSeenAt:'2026-12-26T10:00:00Z', ...extra });
describe('task focus evidence', () => {
  it('uses role, freshness and location and excludes confirmed skills', () => {
    const jobs = [job('a', ['SQL','Statistics']), job('a', ['SQL']), job('b', ['Statistics']),
      job('c', ['Excel'], { location:'Canada' }), job('d', ['Research'], { feedState:'source_unavailable' }),
      job('e', ['Excel'], { title:'Project Manager' })];
    const result = taskFocusEvidence(jobs, { country:'India', skills:['SQL'] }, 'bi', now);
    expect(result.listings).toBe(2);
    expect(result.tasks[0].options).toEqual([]);
    expect(result.tasks[1].options[0]).toMatchObject({ skill:'Statistics', matches:[{ id:'a' }, { id:'b' }] });
  });
  it('handles unknown roles and empty evidence without inventing a recommendation', () => {
    expect(taskFocusEvidence([], {}, 'unknown', now)).toBeNull();
    expect(taskFocusEvidence([], { country:'India' }, 'bi', now).tasks.every(t => !t.options.length)).toBe(true);
  });
  it('uses known skill names and two distinct tasks per role', () => {
    for (const role of TASK_ROLES) {
      expect(role.tasks).toHaveLength(2);
      expect(role.tasks[0].id).not.toBe(role.tasks[1].id);
      for (const task of role.tasks) for (const skill of task.skills) expect(SKILLS).toContain(skill);
    }
  });
});
