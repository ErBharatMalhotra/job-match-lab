import { describe, expect, it } from 'vitest';
import { addApplicationNote, changeApplicationStatus, createApplication, followUpState, localDay,
  removeApplicationNote, updateApplicationDetails, validDay } from '../src/lib/application-activity.js';

const at = '2026-12-21T12:00:00Z', job = { id: 'one', title: 'Analyst' };
describe('application activity', () => {
  it('records real status changes and preserves legacy entries without invented history', () => {
    const entry = createApplication(job, at);
    expect(entry.activity[0]).toMatchObject({ type: 'status', text: 'Saved', at: '2026-12-21T12:00:00.000Z' });
    expect(changeApplicationStatus(entry, 'Saved', at)).toBe(entry);
    expect(changeApplicationStatus(entry, 'Invalid', at)).toBe(entry);
    const legacy = { status: 'Applied', job };
    const changed = changeApplicationStatus(legacy, 'Interview', at);
    expect(changed.activity).toHaveLength(1);
    expect(changed.activity[0]).toMatchObject({ type: 'status', text: 'Interview' });
    expect(legacy.activity).toBeUndefined();
  });
  it('adds and removes notes without removing status history', () => {
    const entry = createApplication(job, at);
    expect(addApplicationNote(entry, '  ', at)).toBe(entry);
    expect(addApplicationNote(entry, 'x'.repeat(1001), at)).toBe(entry);
    const noted = addApplicationNote(entry, '  Talked to recruiter  ', at);
    expect(noted.activity[1].text).toBe('Talked to recruiter');
    expect(removeApplicationNote(noted, noted.activity[1].id).activity).toEqual(entry.activity);
    expect(removeApplicationNote(noted, entry.activity[0].id).activity).toHaveLength(2);
  });
  it('validates local dates and tracks follow-ups without exposing contacts in the timeline', () => {
    expect(validDay('2026-02-30')).toBe(false);
    expect(validDay('2028-02-29')).toBe(true);
    expect(validDay('2026-2-1')).toBe(false);
    const entry = createApplication(job, at);
    expect(updateApplicationDetails(entry, { date: 'bad' }, at)).toBe(entry);
    const updated = updateApplicationDetails(entry, { date: '2026-12-22', action: 'Email recruiter',
      name: 'Private Name', email: 'private@example.com' }, at);
    expect(followUpState(updated, '2026-12-21')).toBe('upcoming');
    expect(followUpState(updated, '2026-12-22')).toBe('today');
    expect(followUpState(updated, '2026-12-23')).toBe('overdue');
    expect(followUpState({ ...updated, status: 'Closed' }, '2026-12-23')).toBe('none');
    expect(JSON.stringify(updated.activity)).not.toContain('Private Name');
    expect(updateApplicationDetails(updated, { date: '', action: '', name: '', email: '' }, at).activity.at(-1).text).toBe('Follow-up cleared');
    expect(localDay(new Date(2026, 11, 21, 12))).toBe('2026-12-21');
  });
});
