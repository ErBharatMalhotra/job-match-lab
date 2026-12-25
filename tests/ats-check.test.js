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
  it('excludes explicit denials and learning goals without suppressing separate evidence', () => {
    const description = 'Required skills:\nPython\nSQL\nDocker';
    const resume = 'No experience with Python and Docker\nBuilt SQL tools with no downtime\nCurrently learning Docker';
    const report = analyzeAts({ resume, description });
    expect(report.rows.find(r => r.skill === 'Python')).toMatchObject({ present:false, qualifiedOnly:true });
    expect(report.rows.find(r => r.skill === 'Docker')).toMatchObject({ present:false, qualifiedOnly:true });
    expect(report.rows.find(r => r.skill === 'SQL')).toMatchObject({ present:true, qualifiedOnly:false });
    expect(report.score).toBe(33);
    const updated = appendConfirmedSkill(resume, 'Python', ['Python']);
    expect(analyzeAts({ resume:updated, description }).rows.find(r => r.skill === 'Python').present).toBe(true);
    expect(analyzeAts({ resume:'Learning Python; built Python services', description }).rows.find(r => r.skill === 'Python').present).toBe(true);
    expect(analyzeAts({ resume:'No experience with Python and built SQL tools', description }).rows.find(r => r.skill === 'SQL').present).toBe(true);
  });
  it('handles common denial notation and avoids confusing machine learning with a learning goal', () => {
    const description = 'Python, SQL, Docker';
    const report = analyzeAts({ resume:'Python: no experience\nNo Docker knowledge\nBuilt machine learning models using SQL', description });
    expect(report.rows.find(r => r.skill === 'Python').qualifiedOnly).toBe(true);
    expect(report.rows.find(r => r.skill === 'Docker').qualifiedOnly).toBe(true);
    expect(report.rows.find(r => r.skill === 'SQL').present).toBe(true);
    expect(analyzeAts({ resume:'Built a learning platform using SQL', description }).rows.find(r => r.skill === 'SQL').present).toBe(true);
  });
});
