import { describe, expect, it } from 'vitest';
import { calendarEvent, draftLetter, interviewQuestions } from '../src/lib/application-kit.js';

const job = { id: 'one', title: 'Analyst, Senior', company: 'A;B', skills: ['SQL', 'SQL', 'Python'], url: 'https://example.com/job' };
describe('application kit', () => {
  it('uses only supplied experience and labels sample material', () => {
    const profile = { name: 'Asha', bullets: ['Built 3 reports.'], isSample: false };
    expect(draftLetter('Cover letter', job, profile)).toContain('Built 3 reports.');
    expect(draftLetter('Cover letter', job, { ...profile, isSample: true })).not.toContain('Built 3 reports.');
    expect(draftLetter('Cover letter', job, { ...profile, isSample: true })).toContain('[Your name]');
    expect(draftLetter('Follow-up', job, profile)).toContain('Analyst, Senior');
    expect(draftLetter('Thank you', job, profile)).toContain('[specific topic discussed]');
  });
  it('deduplicates skill prompts and handles missing skills', () => {
    expect(interviewQuestions(job).filter(q => q.includes('SQL'))).toHaveLength(1);
    expect(interviewQuestions({})).toHaveLength(3);
  });
  it('exports UTC calendar events with escaped text and rejects invalid input', () => {
    const event = calendarEvent(job, '2026-12-21T10:00', 30);
    expect(event).toContain('BEGIN:VEVENT');
    expect(event).toContain('Analyst\\, Senior');
    expect(event).toContain('A\\;B');
    expect(event).toMatch(/DTSTART:[0-9]{8}T[0-9]{6}Z/);
    expect(calendarEvent(job, '', 30)).toBeNull();
    expect(calendarEvent(job, 'bad', 30)).toBeNull();
    expect(calendarEvent(job, '2026-12-21T10:00', 0)).toBeNull();
    expect(calendarEvent(job, '2026-12-21T10:00', 481)).toBeNull();
  });
  it('folds long calendar lines without splitting UTF-8 characters', () => {
    const event = calendarEvent({ ...job, title: 'नमस्ते'.repeat(30) }, '2026-12-21T10:00');
    expect(event.split('\r\n').every(line => new TextEncoder().encode(line).length <= 75)).toBe(true);
    expect(event.replace(/\r\n /g, '')).toContain('नमस्ते'.repeat(30));
  });
});
