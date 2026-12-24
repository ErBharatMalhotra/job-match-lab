import { readFile, writeFile } from 'node:fs/promises';
import { groupListings } from '../src/lib/listings.js';
import { locationStatus } from '../src/lib/matching.js';
import { postingFreshness } from '../src/lib/freshness.js';

const read = async path => JSON.parse(await readFile(path, 'utf8'));
const snapshot = await read('src/data/jobs.json');
const baseline = await read('evidence/benchmarks/field-baseline.json');
const fields = await read('evidence/benchmarks/field-regression.json');
const otherFieldReview = await read('evidence/benchmarks/field-other-validation.json');
const fieldCoverage = await read('evidence/benchmarks/field-coverage.json');
const skills = await read('evidence/benchmarks/quality-skill-regression.json');
const links = await read('evidence/benchmarks/link-health.json');
const now = Date.parse(snapshot.generatedAt);
const recent = snapshot.jobs.filter(job => postingFreshness(job, now) === 'recent');
const rawOther = snapshot.jobs.filter(job => job.field === 'Other').length;
const effectiveOther = fieldCoverage.fields.Other.recent + fieldCoverage.fields.Other.retained;
const groups = groupListings(snapshot.jobs, now);
const locations = Object.fromEntries(['India', 'United States', 'United Kingdom'].map(country => {
  const counts = { supported: 0, restricted: 0, unknown: 0 };
  for (const job of recent) counts[locationStatus(job.location, country)]++;
  return [country, counts];
}));
const report = {
  snapshotAt: snapshot.generatedAt,
  fields: {
    baseline: baseline.passed, regression: fields.passed, total: fields.total, excluded: fields.excluded,
    storedOther: rawOther,
    effectiveOther,
    legacyOtherReclassifiedByCurrentRules: rawOther - effectiveOther,
    additionalOtherReview: { passed: otherFieldReview.passed, total: otherFieldReview.total,
      excluded: otherFieldReview.excluded, independent: false }
  },
  skillCues: skills.selectedSkillCues,
  locationReview: skills.adjudicatedLocation,
  locationTextCounts: locations,
  listings: { indexed: snapshot.jobs.length, recent: recent.length, displayedGroups: groups.length,
    crossSourceGroups: groups.filter(job => job.alternates?.length).length },
  linkSample: { checkedAt: links.checkedAt, counts: links.counts },
  limitations: [
    'Field and skill samples were reviewed by the developer and reused for tuning.',
    'Location counts reflect text only and do not establish work authorization.',
    'Cross-source grouping is conservative and may miss duplicates. Older indexes already removed some duplicates.',
    'Reachable links do not prove an open vacancy. Link checks are a small sample.'
  ]
};
await writeFile('evidence/benchmarks/quality-summary.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
