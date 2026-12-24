import { describe, expect, it } from 'vitest';
import { candidateSkills, classifySkillEvidence, deduplicate, extractSkills, locationStatus, makeJob, normalizeText, recommendSkills, safeUrl, simulate, simulationSkills, skillCoverage } from '../src/lib/matching.js';
import { comparePosting } from '../src/lib/changes.js';
import { fromHimalayas, fromJobicy, fromGreenhouse, fromLever, fromAshby } from '../src/lib/adapters.js';

const job = (id, skills, location = 'India') => ({ id, skills, location, title: 'Engineer', company: 'Example', description: 'Build software' });

describe('skill extraction', () => {
  it.each(['not necessary', 'not essential', 'not mandatory', 'not needed', 'not a requirement'])(
    'keeps explicitly %s skills out of required cues', phrase => {
      expect(classifySkillEvidence('Requirements\nPython is ' + phrase).Python).toBe('optional');
    });
  it('does not promote explicit optional or unrequired experience to requirements', () => {
    for (const description of [
      'Requirements\nPython is optional',
      'Requirements\nNo prior Python experience required',
      'Requirements\nNo experience with Python required',
      'Qualifications\nNo prior experience with Python is required'
    ]) expect(classifySkillEvidence(description).Python).toBe('optional');
  });
  it('does not let an explicitly unrequired skill unlock required-mode coverage', () => {
    const listing = makeJob({ source: 'Fixture', sourceId: 'not-required', title: 'Associate',
      company: 'Example', location: 'India', url: 'https://example.com/not-required',
      description: 'Requirements\nNo experience with Python required' });
    expect(simulate([listing], [], ['Python'], 'India', 'required').unlocked).toHaveLength(0);
  });
  it('recognizes candidate headings and direct qualifications outside a heading', () => {
    expect(classifySkillEvidence("You're gonna crush it if\nYou have five years of accounting experience.\nWhat you'll do\nUse Excel"))
      .toEqual({ Excel: 'mentioned', Accounting: 'required' });
    expect(classifySkillEvidence('You have strong skills in core Java.').Java).toBe('required');
    expect(classifySkillEvidence('You have a builder mentality and build Salesforce workflows.').Salesforce)
      .toBe('mentioned');
    expect(classifySkillEvidence('You have experience with SQL.').SQL).toBe('required');
    expect(classifySkillEvidence('Qualifications\nA passion for building CI/CD pipelines')['CI/CD'])
      .toBe('mentioned');
    expect(classifySkillEvidence('Additional skills we value\nLinux experience').Linux).toBe('preferred');
    expect(classifySkillEvidence('What we’re looking for in you\nLinux experience').Linux).toBe('required');
  });
  it('scopes alternatives to the skills actually offered as alternatives', () => {
    expect(extractSkills('Python or Go')).toEqual(['Python', 'Go']);
    expect(extractSkills('go to the office')).not.toContain('Go');
    expect(classifySkillEvidence('Requirements\nExperience with Python or Go; Linux experience'))
      .toEqual({ Python: 'mentioned', Go: 'mentioned', Linux: 'required' });
    expect(classifySkillEvidence('Requirements\nExperience with Python or Java, plus Linux experience').Linux)
      .toBe('required');
  });
  it('recognizes qualification headings and Portuguese requirements', () => {
    expect(classifySkillEvidence('Requisitos\nExperiência com React\nConhecimento de SQL'))
      .toEqual({ React: 'required', SQL: 'required' });
    expect(classifySkillEvidence('About You\nProficiency with Excel')).toEqual({ Excel: 'required' });
    expect(classifySkillEvidence('Qualifications\nAccounting experience')).toEqual({ Accounting: 'required' });
  });
  it('keeps alternatives and examples separate from the preceding requirement', () => {
    expect(classifySkillEvidence('Requirements\nExperience with SQL, Python, or Looker'))
      .toMatchObject({ SQL: 'mentioned', Python: 'mentioned' });
    expect(classifySkillEvidence('Qualifications\nGit experience\nCloud providers such as AWS'))
      .toMatchObject({ Git: 'required', AWS: 'mentioned' });
  });
  it('preserves headings and list boundaries from encoded feed HTML', () => {
    const text = normalizeText('&lt;h2&gt;Who You Are&lt;/h2&gt;&lt;li&gt;Kubernetes experience&lt;/li&gt;');
    expect(text).toBe('Who You Are\nKubernetes experience');
    expect(classifySkillEvidence(text).Kubernetes).toBe('required');
    expect(classifySkillEvidence('Strongly Preferred Qualifications\nLinux experience').Linux).toBe('preferred');
  });
  it('recognizes qualification headings and keeps preferred examples scoped', () => {
    expect(classifySkillEvidence('Must have\nPython experience\nStrong plus\nDocker experience'))
      .toEqual({ Python: 'required', Docker: 'preferred' });
    expect(classifySkillEvidence('Requirements\nExperience with infrastructure tooling (e.g. Terraform)'))
      .toEqual({ Terraform: 'mentioned' });
  });
  it('handles alternatives, explicit optional lists and grouped advantages', () => {
    expect(classifySkillEvidence('Requirements\nPython or Java experience'))
      .toEqual({ Java: 'mentioned', Python: 'mentioned' });
    expect(classifySkillEvidence('We use Redis and JavaScript, but expertise in these is not required.'))
      .toEqual({ JavaScript: 'optional', Redis: 'optional' });
    expect(classifySkillEvidence('Requirements\nFamiliarity with Docker and Kubernetes is an advantage.'))
      .toEqual({ Docker: 'preferred', Kubernetes: 'preferred' });
    expect(classifySkillEvidence('Who You Are\nProficiency in Kubernetes and public cloud (AWS, Azure, GCP).'))
      .toMatchObject({ Kubernetes: 'required', AWS: 'mentioned', Azure: 'mentioned', GCP: 'mentioned' });
    expect(classifySkillEvidence('Minimum Requirements\nStrong skills in Python, Go, or similar languages.').Python)
      .toBe('mentioned');
  });
  it('separates explicit cues and leaves conflicts as mentions', () => {
    expect(classifySkillEvidence('Python is required.\nSQL is preferred.\nDocker is not required.'))
      .toEqual({ Python: 'required', SQL: 'preferred', Docker: 'optional' });
    expect(classifySkillEvidence('React is required.\nReact is preferred.').React).toBe('mentioned');
  });
  it('uses explicit section headings and leaves title-only skills as mentions', () => {
    expect(classifySkillEvidence('Requirements\nPython\nBenefits\nSQL', 'React Engineer'))
      .toEqual({ React: 'mentioned', Python: 'required', SQL: 'mentioned' });
  });
  it('does not transfer a preference to other skills in the same sentence', () => {
    expect(classifySkillEvidence('SQL proficiency for reporting (Python preferred).'))
      .toEqual({ SQL: 'mentioned', Python: 'preferred' });
    expect(classifySkillEvidence('SQL for reporting (an unrelated credential is a plus).').SQL)
      .toBe('mentioned');
  });
  it('recognizes bonus headings and stops at unrelated sections', () => {
    expect(classifySkillEvidence('Bonus Points if you:\nPython experience\nBenefits:\nSQL'))
      .toEqual({ Python: 'preferred', SQL: 'mentioned' });
    expect(classifySkillEvidence('No Python required.').Python).toBe('optional');
  });
  it('keeps examples and certification providers as mentions', () => {
    expect(classifySkillEvidence('Preferred Qualifications:\nTools such as Python and SQL'))
      .toEqual({ Python: 'mentioned', SQL: 'mentioned' });
    expect(classifySkillEvidence('Preferred Qualifications:\nCertifications from AWS'))
      .toEqual({ AWS: 'mentioned' });
  });
  it('recognizes aliases and punctuation without matching Java inside JavaScript', () => {
    expect(extractSkills('JavaScript, Next.js, NodeJS, C++ and k8s')).toEqual(
      expect.arrayContaining(['JavaScript', 'Next.js', 'Node.js', 'C++', 'Kubernetes'])
    );
    expect(extractSkills('JavaScript')).not.toContain('Java');
  });
  it('avoids matching Go in ordinary prose', () => expect(extractSkills('go to the office')).not.toContain('Go'));
  it('recognizes Go language aliases', () => expect(extractSkills('Golang')).toContain('Go'));
  it('recognizes Go in a programming context', () => {
    expect(extractSkills('Proficiency in Go for backend services')).toContain('Go');
    expect(extractSkills('We go to the office')).not.toContain('Go');
  });
  it('reports missing mentions without dividing by zero', () => {
    expect(skillCoverage(job('a', []), []).ratio).toBe(0);
    expect(skillCoverage(job('b', ['React', 'SQL']), ['React']).missing).toEqual(['SQL']);
  });
});

describe('location evidence', () => {
  it('recognizes explicit country lists while preserving uncertainty for regions', () => {
    expect(locationStatus('Poland, Estonia', 'India')).toBe('restricted');
    expect(locationStatus('Canada, United States', 'US')).toBe('supported');
    expect(locationStatus('Poland, Europe', 'India')).toBe('unknown');
    expect(locationStatus('Remote - US', 'United States')).toBe('supported');
    expect(locationStatus('Toronto, Canada-Remote', 'Canada')).toBe('supported');
    expect(locationStatus('USA timezones, Remote', 'United States')).toBe('unknown');
  });
  it('recognizes formal country names in joined lists without treating US state codes as India', () => {
    const location = 'Australia, Canada, United Kingdom of Great Britain and Northern Ireland, and United States of America';
    expect(locationStatus(location, 'United Kingdom')).toBe('supported');
    expect(locationStatus(location, 'United States')).toBe('supported');
    expect(locationStatus('Indianapolis, IN, United States', 'India')).not.toBe('supported');
    expect(simulate([job('indiana', ['SQL'], 'Indianapolis, IN, United States')], [], ['SQL'], 'India').eligibleCount)
      .toBe(0);
  });
  it.each([
    ['Worldwide', 'India', 'supported'],
    ['Anywhere', 'India', 'supported'],
    ['India, Germany', 'India', 'supported'],
    ['United States', 'India', 'restricted'],
    ['US', 'United States', 'supported'],
    ['US Only', 'United States', 'supported'],
    ['US Only', 'India', 'restricted'],
    ['UK Only', 'United Kingdom', 'supported'],
    ['United States', 'US', 'supported'],
    ['USA, Canada, USA timezones', 'India', 'unknown'],
    ['Worldwide except India', 'India', 'restricted'],
    ['Remote', 'India', 'unknown'],
    ['Europe', 'India', 'unknown'],
    ['', 'India', 'unknown']
  ])('%s / %s → %s', (location, country, expected) => {
    expect(locationStatus(location, country)).toBe(expected);
  });
});

describe('simulation', () => {
  it('compares required cues separately from optional and unclear mentions', () => {
    const postings = [
      { ...job('a', ['React', 'SQL', 'Docker']), skillEvidence: { React: 'required', SQL: 'preferred', Docker: 'mentioned' } },
      { ...job('b', ['Python']), skillEvidence: { Python: 'preferred' } },
      job('legacy', ['AWS'])
    ];
    expect(simulationSkills(postings[0], 'required')).toEqual(['React']);
    const required = simulate(postings, [], ['React'], 'India', 'required');
    expect(required.unlocked.map(j => j.id)).toEqual(['a']);
    expect(required.eligibleCount).toBe(1);
    expect(required.excludedNoSignals).toBe(2);
    expect(simulate(postings, [], ['React'], 'India', 'mentions').unlocked).toHaveLength(0);
    expect(candidateSkills(postings, [], 'India', 8, 'required')).toEqual(['React']);
  });
  it('uses the selected basis in the learning-budget planner', () => {
    const postings = [
      { ...job('a', ['React', 'SQL']), skillEvidence: { React: 'required', SQL: 'preferred' } },
      { ...job('b', ['React']), skillEvidence: { React: 'mentioned' } }
    ];
    const plan = recommendSkills(postings, [], 'India', 10, { React: 10, SQL: 10 }, ['React', 'SQL'], 'required');
    expect(plan).toEqual({ skills: ['React'], hours: 10, unlocked: 1 });
  });
  it('counts only supported postings with detected skills', () => {
    const jobs = [job('a', ['React']), job('b', ['React', 'SQL']), job('c', ['SQL'], 'United States'), job('d', []), job('e', ['SQL'], 'Remote')];
    const result = simulate(jobs, ['React'], ['SQL'], 'India');
    expect(result.before.map(j => j.id)).toEqual(['a']);
    expect(result.unlocked.map(j => j.id)).toEqual(['b']);
    expect(result.eligibleCount).toBe(2);
  });
  it('does not mutate confirmed skills', () => {
    const skills = ['React'];
    simulate([job('a', ['React', 'Docker'])], skills, ['Docker'], 'India');
    expect(skills).toEqual(['React']);
  });
  it('finds the best combination under the hour budget', () => {
    const jobs = [job('a', ['React', 'SQL']), job('b', ['SQL', 'Docker']), job('c', ['SQL', 'Docker']), job('d', ['AWS'], 'United States')];
    const result = recommendSkills(jobs, [], 'India', 20, { React: 10, SQL: 10, Docker: 10, AWS: 1 }, ['React', 'SQL', 'Docker', 'AWS']);
    expect(result.skills.sort()).toEqual(['Docker', 'SQL']);
    expect(result.hours).toBe(20);
    expect(result.unlocked).toBe(2);
  });
  it('accepts decimal skill costs whose sum equals the available budget', () => {
    const result = recommendSkills(
      [{ ...job('decimal', ['SQL', 'Python'], 'Worldwide') }], [], 'India', 2.4,
      { SQL: 1.1, Python: 1.3 }, ['SQL', 'Python']
    );
    expect(result).toEqual({ skills: ['SQL', 'Python'], hours: 2.4, unlocked: 1 });
  });
  it('ranks missing skills only for supported locations', () => {
    expect(candidateSkills([job('a', ['SQL']), job('b', ['Docker'], 'United States')], [], 'India')).toEqual(['SQL']);
  });
  it('returns no recommendation when the budget is insufficient', () => {
    expect(recommendSkills([job('a', ['SQL'])], [], 'India', 5, { SQL: 10 }, ['SQL']).unlocked).toBe(0);
  });
});

describe('normalization and sources', () => {
  it('strips markup and decodes common entities', () => expect(normalizeText('<p>R&amp;D</p>')).toBe('R&D'));
  it('rejects non-web links', () => {
    expect(safeUrl('javascript:alert(1)')).toBe('');
    expect(safeUrl('https://example.com/job')).toBe('https://example.com/job');
  });
  it('rejects incomplete records', () => expect(makeJob({ source: 'Test', title: 'Role' })).toBeNull());
  it('deduplicates by source id and normalized company, title and location', () => {
    const a = job('a', ['React']);
    expect(deduplicate([a, a, { ...a, id: 'b', title: 'Engineer!' }])).toHaveLength(1);
  });
  it('maps source fields and extracts skills', () => {
    const record = fromHimalayas({ guid: 'https://example.com/1', title: 'React Engineer', companyName: 'Acme', locationRestrictions: ['India'], description: '<p>SQL</p>' });
    expect(record.skills).toEqual(expect.arrayContaining(['React', 'SQL']));
    expect(record.location).toBe('India');
    expect(fromJobicy({ id: 1, jobTitle: 'Python Engineer', companyName: 'Acme', jobGeo: 'Anywhere', url: 'https://example.com/1' }).source).toBe('Jobicy');
  });
  it('maps company board formats', () => {
    expect(fromGreenhouse({ id: 1, title: 'React Engineer', absolute_url: 'https://example.com/1', location: { name: 'Remote' } }, 'Acme').source).toBe('Greenhouse');
    expect(fromLever({ id: 'a', text: 'Engineer', hostedUrl: 'https://example.com/2', categories: { location: 'India' } }, 'Acme').location).toBe('India');
    expect(fromAshby({ id: 'b', title: 'Engineer', jobUrl: 'https://example.com/3', location: 'India' }, 'Acme').source).toBe('Ashby');
  });
});

describe('posting history', () => {
  it('records only observed changes', () => {
    const before = job('a', ['React']);
    expect(comparePosting(before, before, '2026-12-20')).toBeNull();
    const change = comparePosting(before, { ...before, skills: ['React', 'Docker'], location: 'United States' }, '2026-12-21');
    expect(change.addedSkills).toEqual(['Docker']);
    expect(change.locationChanged).toBe(true);
  });
});
