import { describe, expect, it } from 'vitest';
import { parseResumeProfile, mergeImportedProfile, profileEditDraft, finalizeProfileEdit } from '../src/lib/resume-profile.js';
import { pdfPageText } from '../src/lib/pdf-layout.js';

describe('local resume profile import', () => {
  it('drops removed skill evidence on manual save and never promotes sample proofs', () => {
    const draft = { name:' Alex ', isSample:false, skills:['SQL'], bullets:[],
      skillProofs:{ SQL:{ note:'SQL project' }, React:{ note:'React project' } } };
    const saved = finalizeProfileEdit(draft);
    expect(saved).toMatchObject({ name:'Alex', skills:['SQL'], skillProofs:{ SQL:{ note:'SQL project' } } });
    expect(finalizeProfileEdit({ ...saved, skills:['SQL','React'] }).skillProofs.React).toBeUndefined();
    expect(finalizeProfileEdit({ ...draft, isSample:true }).skillProofs).toBeUndefined();
    expect(draft.skillProofs.React).toBeDefined();
  });
  it('never promotes sample claims when opening profile editing', () => {
    const sample = { name:'Sample', country:'India', isSample:true, skills:['React'], bullets:['Example'], skillProofs:{ React:{} } };
    expect(profileEditDraft(sample)).toEqual({ name:'', country:'', isSample:true, skills:[], bullets:[] });
    const real = { name:'Real', country:'India', isSample:false, skills:['SQL'], bullets:['Built reports'] };
    const draft = profileEditDraft(real);
    draft.skills.push('Python');
    expect(real.skills).toEqual(['SQL']);
    expect(draft.bullets).toEqual(real.bullets);
  });
  it('maps LinkedIn sidebar and main sections into editable fields', () => {
    const parsed = parseResumeProfile(`Contact
https://www.linkedin.com/in/example
Top Skills
React
Python
SQL
Languages
English
Asha Sharma
Senior Software Engineer
Bengaluru, India
Summary
Experienced engineer.
Experience
Software Engineer
Example Systems
2021 - 2024
Built React dashboards and Python APIs.
Education
Example University
Computer Science`);
    expect(parsed).toMatchObject({ name:'Asha Sharma', headline:'Senior Software Engineer', country:'India',
      contact:'https://www.linkedin.com/in/example', education:'Example University · Computer Science',
      bullets:['Built React dashboards and Python APIs.'], skills:['React','Python','SQL'] });
  });
  it('handles ordinary resume bullets and excludes negative skill statements', () => {
    const parsed = parseResumeProfile('Jordan Lee\nData Analyst\njordan@example.com\nSkills\nSQL, Excel\nNo Python experience\nExperience\n- Built SQL reports for sales.\nEducation\nExample University');
    expect(parsed.name).toBe('Jordan Lee');
    expect(parsed.contact).toBe('jordan@example.com');
    expect(parsed.skills).toContain('SQL');
    expect(parsed.skills).not.toContain('Python');
    expect(parsed.bullets).toEqual(['Built SQL reports for sales.']);
  });
  it('clears sample claims and preserves unrecognized real fields', () => {
    const parsed = parseResumeProfile('Jordan Lee\nData Analyst\nSkills\nSQL');
    const sample = { name:'Sample profile', isSample:true, country:'India', skills:['React'], bullets:['Example claim'] };
    expect(mergeImportedProfile(sample, parsed)).toMatchObject({ name:'Jordan Lee', isSample:false, skills:['SQL'], bullets:[] });
    const real = { name:'Existing', isSample:false, education:'Existing degree', bullets:['Existing work'], skills:['React'] };
    expect(mergeImportedProfile(real, parsed)).toMatchObject({ education:'Existing degree', bullets:['Existing work'], skills:['SQL'] });
    expect(mergeImportedProfile(real, { ...parsed, skills:[], replaceSkills:true }).skills).toEqual([]);
  });

  it('merges reviewed imports without removing existing skills, evidence or bullet order', () => {
    const current = { name:'Existing', country:'India', skills:['SQL','React'],
      bullets:['Built a dashboard.'], skillProofs:{ SQL:{ note:'Used SQL', recordedAt:'2026-01-01' } } };
    const parsed = { name:'', country:'', skills:['sql','Python'], bullets:[' built a dashboard. ', 'Automated reports.'],
      replaceSkills:true, replaceBullets:true, listMode:'merge' };
    expect(mergeImportedProfile(current, parsed)).toMatchObject({ name:'Existing', country:'India',
      skills:['SQL','React','Python'], bullets:['Built a dashboard.','Automated reports.'],
      skillProofs:current.skillProofs });
    expect(current.skills).toEqual(['SQL','React']);
    expect(mergeImportedProfile(current, { ...parsed, listMode:'replace' }).skills).toEqual(['sql','Python']);
  });
  it('reads two columns in order and preserves single-column fallback', () => {
    const item = (str, x, y, width) => ({ str, transform:[1,0,0,1,x,y], width, hasEOL:true });
    const items = [item('Contact',20,90,40),item('Asha Sharma',230,90,90),
      item('Top Skills',20,70,55),item('Engineer',230,70,80),item('React',20,50,35),item('Experience',230,50,80),
      item('Python',20,30,40),item('Built tools',230,30,70)];
    expect(pdfPageText(items, 600)).toBe('Contact\nTop Skills\nReact\nPython\nAsha Sharma\nEngineer\nExperience\nBuilt tools');
    expect(pdfPageText(items.slice(0,1),600)).toBe('Contact\n');
  });
  it('removes evidence for skills removed by a reviewed replacement', () => {
    const current = { skills:['SQL','React'], bullets:[], skillProofs:{
      SQL:{ note:'SQL project', recordedAt:'2026-01-01' },
      React:{ note:'React project', recordedAt:'2026-01-01' }
    } };
    const parsed = { skills:['SQL'], bullets:[], replaceSkills:true, listMode:'replace' };
    const next = mergeImportedProfile(current, parsed);
    expect(Object.keys(next.skillProofs)).toEqual(['SQL']);
    expect(Object.keys(current.skillProofs)).toEqual(['SQL','React']);
    expect(mergeImportedProfile({ ...current, isSample:true }, parsed).skillProofs).toBeUndefined();
  });
});
