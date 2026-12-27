import { describe, expect, it } from 'vitest';
import { JOB_FIELDS } from '../src/lib/fields.js';
import { SKILLS } from '../src/lib/matching.js';
import { careerGuidance, evaluateScenario, GUIDE_CATEGORIES, SAMPLE_ANSWERS } from '../src/lib/career-guide.js';

const now = Date.parse('2026-12-26T12:00:00Z');
const job = (id, field, skills, extra = {}) => ({ id, field, skills, title:'Example role', company:'Example',
  url:'https://example.com/' + id, location:'India', lastSeenAt:'2026-12-26T10:00:00Z', ...extra });
const profile = { country:'India', skills:['Excel'] };

describe('career guide', () => {
  it('provides labelled editorial examples and working sample checks for every field', () => {
    expect(Object.keys(GUIDE_CATEGORIES)).toEqual(JOB_FIELDS);
    expect(SAMPLE_ANSWERS).toHaveLength(JOB_FIELDS.length);
    JOB_FIELDS.forEach((field, i) => {
      const row = GUIDE_CATEGORIES[field];
      expect(row.task && row.judgment && row.scenario).toBeTruthy();
      if (row.skill) expect(SKILLS).toContain(row.skill);
      if (row.decisionSkill) expect(SKILLS).toContain(row.decisionSkill);
      expect(evaluateScenario(field, SAMPLE_ANSWERS[i]).every(check => check.detected), field).toBe(true);
    });
  });
  it('uses recent supported linked listings and does not change the profile', () => {
    const jobs = [job('a','Technology',['SQL','Excel']), job('a','Technology',['Python']),
      job('b','Technology',['Python'],{ location:'Canada' }),
      job('c','Technology',['Java'],{ feedState:'source_unavailable' }),
      job('d','Technology',['Rust'],{ url:'javascript:alert(1)' })];
    const result = careerGuidance(jobs, profile, { field:'Technology', now });
    expect(result.main).toMatchObject({ skill:'SQL', type:'grow' });
    expect(result.main.matches).toHaveLength(1);
    expect(profile.skills).toEqual(['Excel']);
  });
  it('compares growth and exploration and honors budget and assumption choices', () => {
    const jobs = [job('a','Technology',['SQL','Quality assurance']),
      job('b','Customer Support',['Customer service','Excel'])];
    expect(careerGuidance(jobs,profile,{field:'Technology',priority:'growth',now}).main.type).toBe('grow');
    const result = careerGuidance(jobs,profile,{field:'Technology',priority:'explore',now});
    expect(result.main.type).toBe('explore');
    expect(result.alternative.type).toBe('grow');
    expect(careerGuidance(jobs,profile,{field:'Technology',hours:0,now}).main).toBeNull();
    expect(careerGuidance([jobs[0]],profile,{field:'Technology',priority:'judgment',now}).main.skill).toBe('Quality assurance');
    expect(careerGuidance([jobs[0]],profile,{field:'Technology',priority:'judgment',assumeAssistance:false,now}).main.decisionLink).toBe(false);
  });
  it('handles missing evidence and makes word checks explicit', () => {
    expect(careerGuidance([],profile,{field:'Other',now}).main).toBeNull();
    expect(evaluateScenario('Customer Support','').every(c => !c.detected)).toBe(true);
    expect(evaluateScenario('Customer Support','I will check the payment today').every(c => c.detected)).toBe(true);
    expect(evaluateScenario('unknown','text')).toBeNull();
  });
});
