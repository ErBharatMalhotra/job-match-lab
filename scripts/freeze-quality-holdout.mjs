import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { assertDisjoint, digest, idKey, titleKey } from './lib/validation-provenance.mjs';

// The input is the private, metadata-only result of freeze-broad-validation.
// Remove overlaps with all previously published holdout fixtures as well.
const [input, outputPath] = process.argv.slice(2);
if (!input?.startsWith('.evidence-private/')) throw new Error('Supply a private frozen input.');
const fixture = JSON.parse(await readFile(input, 'utf8'));
const files = ['broad-validation-fixture', 'practice-validation-fixture', 'resilience-holdout-fixture',
  'fresh-transfer-fixture', 'source-transfer-fixture'];
if (outputPath) files.push('fresh-quality-fixture');
const priorIds = new Set(fixture.exclusions.priorIds);
const priorUrls = new Set(fixture.exclusions.priorUrls);
const priorTitles = new Set(fixture.exclusions.priorTitles);
const hashes = [];
for (const file of files) {
  const bytes = await readFile('evidence/benchmarks/' + file + '.json');
  hashes.push(createHash('sha256').update(bytes).digest('hex'));
  for (const job of JSON.parse(bytes).jobs || []) {
    if (job.id) priorIds.add(digest(idKey(job.id)));
    if (job.url) priorUrls.add(digest(job.url));
    if (job.title) priorTitles.add(digest(titleKey(job.title)));
  }
}
const jobs = fixture.jobs.filter(job => !priorIds.has(digest(idKey(job.id))) &&
  !priorUrls.has(digest(job.url)) && !priorTitles.has(digest(titleKey(job.title))));
const exclusions = { ...fixture.exclusions, priorIds: [...priorIds].sort(),
  priorUrls: [...priorUrls].sort(), priorTitles: [...priorTitles].sort() };
assertDisjoint(jobs, exclusions);
const output = { ...fixture, jobs, exclusions, priorStudyAudit: { ...fixture.priorStudyAudit,
  additionalPublicFixtureHashes: hashes, additionalExcluded: fixture.jobs.length - jobs.length } };
await writeFile(outputPath || 'evidence/benchmarks/fresh-quality-fixture.json', JSON.stringify(output) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ accepted: jobs.length, additionalExcluded: fixture.jobs.length - jobs.length }));
