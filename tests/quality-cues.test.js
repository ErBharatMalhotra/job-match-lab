import { describe, expect, it } from 'vitest';
import { classifySkillEvidence } from '../src/lib/matching.js';

describe('qualification section boundaries', () => {
  it('keeps optional advantages and plural nice-to-have sections preferred', () => {
    expect(classifySkillEvidence('Requirements\nSQL experience\nBig advantage:\nPython experience\nAdvantage:\nDocker experience'))
      .toMatchObject({ SQL:'required', Python:'preferred', Docker:'preferred' });
    expect(classifySkillEvidence('Requirements\nFigma proficiency\nNice to Haves\nHTML/CSS knowledge'))
      .toMatchObject({ Figma:'required', HTML:'preferred', CSS:'preferred' });
  });
  it('recognizes decorated and German qualification headings', () => {
    expect(classifySkillEvidence('🔍 What You Bring\nMastery of Figma')).toMatchObject({ Figma:'required' });
    expect(classifySkillEvidence('Das bringst du mit:\nExcel auf Expertenniveau\nCRM-Systemen\nNice to have:\nPython'))
      .toMatchObject({ Excel:'required', CRM:'required', Python:'preferred' });
  });
  it('keeps examples of a component library from becoming mandatory', () => {
    expect(classifySkillEvidence('What You Bring\nExperience with a component library (React, Storybook or similar)'))
      .toMatchObject({ React:'mentioned' });
  });
  it('distinguishes the verb react from the framework', () => {
    expect(classifySkillEvidence('Requirements\nYou can react quickly to incidents')).not.toHaveProperty('React');
    expect(classifySkillEvidence('Requirements\nreact development experience')).toHaveProperty('React');
    expect(classifySkillEvidence('What You Bring\nYou can react quickly\nExperience with React, TypeScript'))
      .toMatchObject({ React:'required' });
  });
  it('handles Spanish and Portuguese section headings and versioned web skills', () => {
    expect(classifySkillEvidence('Requisitos:\nBackend:\nJava\nFrontend:\nAngular y TypeScript\nRequisitos valorables:\nHTML5 y CSS3'))
      .toMatchObject({ Java:'required', Angular:'required', TypeScript:'required', HTML:'preferred', CSS:'preferred' });
    expect(classifySkillEvidence('Requisitos essenciais:\nExcel\nDiferenciais:\nCRM'))
      .toMatchObject({ Excel:'required', CRM:'preferred' });
  });
  it('recognizes qualification headings with experience and qualifications', () => {
    expect(classifySkillEvidence('Required Qualifications\nSQL experience\nNice to have qualifications\nExcel proficiency'))
      .toMatchObject({ SQL:'required', Excel:'preferred' });
    expect(classifySkillEvidence('Preferred Skills and Experience\nPython experience'))
      .toMatchObject({ Python:'preferred' });
  });
  it('ignores common non-skill uses of Excel and recruiting', () => {
    expect(classifySkillEvidence('Excel at explaining issues.\nRecruiting fraud warning'))
      .not.toHaveProperty('Excel');
    expect(classifySkillEvidence('Recruiting fraud warning')).not.toHaveProperty('Recruiting');
    expect(classifySkillEvidence('Requirements\nExcel proficiency\nRecruiting experience'))
      .toMatchObject({ Excel:'required', Recruiting:'required' });
  });
});
