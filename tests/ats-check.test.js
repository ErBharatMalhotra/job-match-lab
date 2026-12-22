import { describe, expect, it } from 'vitest';
import { analyzeAts, appendConfirmedSkill, applyLineSuggestion } from '../src/lib/ats-check.js';

describe('local ATS coverage estimate', () => {
  it('weights required skills, exposes evidence and recalculates on edits', () => {
    const description = 'Required skills:\nPython\nSQL\nPreferred skills:\nDocker';
    const resume = 'Experience\nBuilt Python tools\nSkills\nPython';
    const report = analyzeAts({ resume, description });
    expect(report.score).toBe(38);
    expect(report.rows.find(r => r.skill === 'Python')).toMatchObject({ present:true });
    expect(report.rows.find(r => r.skill === 'SQL')).toMatchObject({ present:false });
    const updated = appendConfirmedSkill(resume, 'SQL', ['SQL']);
    expect(analyzeAts({ resume:updated, description }).score).toBe(75);
    expect(appendConfirmedSkill(resume, 'SQL', [])).toBe(resume);
    expect(appendConfirmedSkill(updated, 'SQL', ['SQL'])).toBe(updated);
  });
  it('avoids invented scores and guards stale wording edits', () => {
    expect(analyzeAts({ resume:'Hello', description:'A great opportunity' }).score).toBeNull();
    const report = analyzeAts({ resume:'Built a tool', description:'Python' });
    expect(applyLineSuggestion('Built a tool', report.edits[0])).toBe('Developed a tool');
    expect(applyLineSuggestion('Changed text', report.edits[0])).toBe('Changed text');
  });
});
