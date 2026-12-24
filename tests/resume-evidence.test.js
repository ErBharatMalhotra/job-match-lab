import { describe, expect, it } from 'vitest';
import { resumeEvidenceForJob } from '../src/lib/resume-evidence.js';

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
