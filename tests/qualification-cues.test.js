import { describe, expect, it } from 'vitest';
import { classifySkillEvidence } from '../src/lib/matching.js';

describe('minimum and proficiency cues', () => {
  it('recognizes standalone minimum skills alongside preferred sections', () => {
    expect(classifySkillEvidence('Minimum Requirements\nIntermediate SQL and Excel modeling experience\nPreferred Qualifications\nExperience using SQL or spreadsheet models'))
      .toMatchObject({ SQL: 'required', Excel: 'required' });
  });
  it('recognizes explicit programming proficiency without promoting alternatives', () => {
    expect(classifySkillEvidence('Strong coding proficiency in Python and SQL — you must demonstrate live coding skills'))
      .toMatchObject({ Python: 'required', SQL: 'required' });
    expect(classifySkillEvidence('Strong coding proficiency in Python or Java'))
      .toMatchObject({ Python: 'mentioned', Java: 'mentioned' });
  });
  it('keeps role names and explicit conflicts conservative', () => {
    expect(classifySkillEvidence('Minimum requirements\nExperience running a service in sales operations\nPreferred qualifications\nExperience with sales territory adjustments').Sales).toBe('mentioned');
    expect(classifySkillEvidence('Python is required.\nPython is preferred.').Python).toBe('mentioned');
  });
});
