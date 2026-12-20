import { mkdir, writeFile } from 'node:fs/promises';
import { extractSkills, locationStatus, recommendSkills, simulate } from '../src/lib/matching.js';

// Manually authored synthetic cases. These are regression checks, not a
// representative sample of the job market.
const locationCases = [
  ['Worldwide', 'India', 'supported'],
  ['Anywhere', 'India', 'supported'],
  ['India', 'India', 'supported'],
  ['India, Germany', 'India', 'supported'],
  ['United States', 'India', 'restricted'],
  ['Canada', 'India', 'restricted'],
  ['US', 'United States', 'supported'],
  ['UK', 'United Kingdom', 'supported'],
  ['Remote', 'India', 'unknown'],
  ['Europe', 'India', 'unknown'],
  ['Worldwide except India', 'India', 'restricted'],
  ['', 'India', 'unknown']
];
const skillCases = [
  ['React and TypeScript', ['TypeScript', 'React']],
  ['JavaScript only', ['JavaScript']],
  ['C++ and C#', ['C++', 'C#']],
  ['NodeJS and Next.js', ['Next.js', 'Node.js']],
  ['Docker, k8s and SQL', ['SQL', 'Docker', 'Kubernetes']],
  ['Golang and Postgres', ['Go', 'PostgreSQL']],
  ['Go to the office', []],
  ['Python, Django and RESTful APIs', ['Python', 'REST', 'Django']]
];
const checks = [
  ...locationCases.map(([text, country, expected]) => ({
    group: 'location', input: text + ' / ' + country, expected, actual: locationStatus(text, country)
  })),
  ...skillCases.map(([text, expected]) => ({
    group: 'skills', input: text, expected, actual: extractSkills(text)
  }))
].map(check => ({ ...check, passed: JSON.stringify(check.expected) === JSON.stringify(check.actual) }));

const postings = [
  { id: 'a', location: 'India', skills: ['React', 'SQL'] },
  { id: 'b', location: 'India', skills: ['SQL', 'Docker'] },
  { id: 'c', location: 'India', skills: ['SQL', 'Docker'] },
  { id: 'd', location: 'United States', skills: ['AWS'] }
];
const plan = recommendSkills(postings, [], 'India', 20, { React: 10, SQL: 10, Docker: 10, AWS: 1 }, ['React', 'SQL', 'Docker', 'AWS']);
checks.push({ group: 'budget', input: '20-hour synthetic scenario', expected: 2, actual: plan.unlocked, passed: plan.unlocked === 2 && plan.hours === 20 });
const cuePostings = [
  { id: 'cue-a', location: 'India', skills: ['React', 'SQL'], skillEvidence: { React: 'required', SQL: 'preferred' } },
  { id: 'cue-b', location: 'India', skills: ['Python'], skillEvidence: { Python: 'mentioned' } }
];
const cueResult = simulate(cuePostings, [], ['React'], 'India', 'required');
checks.push({ group: 'requirements', input: 'Required cues only', expected: 1, actual: cueResult.unlocked.length,
  passed: cueResult.unlocked.length === 1 && cueResult.excludedNoSignals === 1 });
const cuePlan = recommendSkills(cuePostings, [], 'India', 10, { React: 10, SQL: 10 }, ['React', 'SQL'], 'required');
checks.push({ group: 'budget', input: 'Requirement-aware budget', expected: ['React'], actual: cuePlan.skills,
  passed: JSON.stringify(cuePlan.skills) === JSON.stringify(['React']) && cuePlan.unlocked === 1 });
const passed = checks.filter(c => c.passed).length;
const report = {
  generatedAt: new Date().toISOString(), dataset: 'manually authored synthetic regression cases',
  limitations: 'Small synthetic suite; does not measure real-world eligibility or hiring accuracy.',
  passed, total: checks.length, checks
};
const dir = new URL('../evidence/benchmarks/', import.meta.url);
await mkdir(dir, { recursive: true });
await writeFile(new URL('synthetic.json', dir), JSON.stringify(report, null, 2) + '\n');
console.log(passed + '/' + checks.length + ' synthetic checks passed.');
if (passed !== checks.length) process.exitCode = 1;
