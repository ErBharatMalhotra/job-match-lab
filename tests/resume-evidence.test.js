import { describe, expect, it } from 'vitest';
import { resumeDraftEvidenceForJob, resumeEvidenceForJob } from '../src/lib/resume-evidence.js';

describe('resume evidence for a target job', () => {
  it('distinguishes bullet text, skills-section claims and absent skill text', () => {
    const job = { skills: ['Python', 'SQL', 'React'], skillEvidence: {
      Python: 'required', SQL: 'preferred', React: 'mentioned'
    } };
    const profile = { skills: ['Python', 'SQL'], bullets: ['Built a Python service for internal reporting.'] };
    expect(resumeEvidenceForJob(job, profile)).toEqual([
      { skill: 'Python', importance: 'required', status: 'bullet_text', bulletIndexes: [0], bullets: [profile.bullets[0]] },
      { skill: 'SQL', importance: 'preferred', status: 'skills_list_only', bulletIndexes: [], bullets: [] },
      { skill: 'React', importance: 'mentioned', status: 'not_found', bulletIndexes: [], bullets: [] }
    ]);
  });

  it('matches supported spelling aliases and returns every matching bullet', () => {
    const job = { skills: ['PostgreSQL'] };
    const profile = { skills: ['Postgres'], bullets: ['Queried Postgres data.', 'Maintained PostgreSQL backups.'] };
    expect(resumeEvidenceForJob(job, profile)).toEqual([
      { skill: 'PostgreSQL', importance: 'mentioned', status: 'bullet_text', bulletIndexes: [0, 1], bullets: profile.bullets }
    ]);
  });

  it('handles empty targets and profiles without adding assumptions', () => {
    expect(resumeEvidenceForJob(null, {})).toEqual([]);
    expect(resumeEvidenceForJob({ skills: ['Python'] }, {})).toEqual([
      { skill: 'Python', importance: 'mentioned', status: 'not_found', bulletIndexes: [], bullets: [] }
    ]);
  });
});

describe('evidence in the current resume draft', () => {
  it('distinguishes included, excluded and edited text from master evidence', () => {
    const job = { skills: ['Python', 'SQL', 'React', 'PostgreSQL'] };
    const profile = { skills: ['SQL'], bullets: [
      'Built a Python service.', 'Queried SQL reports.', 'Maintained PostgreSQL backups.'
    ] };
    const result = resumeDraftEvidenceForJob(job, profile, {
      selected: [0, 2], overrides: { 2: 'Maintained React dashboards.' }
    });
    expect(result.map(({ skill, draftStatus }) => [skill, draftStatus])).toEqual([
      ['Python', 'included_original'], ['SQL', 'master_only'],
      ['React', 'edited_draft'], ['PostgreSQL', 'master_only']
    ]);
    expect(result[2].draftBullets).toEqual([{ index: 2, text: 'Maintained React dashboards.', edited: true }]);
    expect(result[2].status).toBe('not_found');
  });

  it('uses the same nonempty bullet indices as the resume preview and respects empty selection', () => {
    const job = { skills: ['Python'] };
    const profile = { bullets: ['', 'Built Python tools.'] };
    expect(resumeDraftEvidenceForJob(job, profile, { selected: [0] })[0].draftStatus).toBe('included_original');
    expect(resumeDraftEvidenceForJob(job, profile, { selected: [] })[0].draftStatus).toBe('master_only');
  });
});
