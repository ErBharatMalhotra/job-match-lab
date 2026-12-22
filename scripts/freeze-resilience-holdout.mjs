import { readFile, writeFile } from 'node:fs/promises';
import { digest, idKey, pairKey, titleKey, assertDisjoint } from './lib/validation-provenance.mjs';
const [output, ...inputs] = process.argv.slice(2);
if (!output?.startsWith('evidence/benchmarks/') || !inputs.length ||
    inputs.some(p => !p.startsWith('.evidence-private/'))) throw new Error('Supply a new fixture path and private snapshots');
const read = async p => JSON.parse(await readFile(p, 'utf8'));
const samples = await Promise.all(inputs.map(read));
const paths = ['src/data/jobs.json', 'evidence/benchmarks/source-transfer-fixture.json',
  'evidence/benchmarks/broad-validation-fixture.json', 'evidence/benchmarks/fresh-transfer-fixture.json'];
const prior = (await Promise.all(paths.map(read))).flatMap(x => x.jobs);
const unique = f => [...new Set(prior.map(j => digest(f(j))))].sort();
const exclusions = { indexIds: unique(j => idKey(j.id)), indexUrls: unique(j => j.url || ''),
  indexPairs: unique(pairKey), priorIds: [], priorUrls: [], priorTitles: unique(j => titleKey(j.title)) };
const candidates = samples.flatMap(s => s.jobs.map(({ id, source, company, title, url, location, field, skills, skillEvidence, cueSource }) =>
  ({ id, source, company, title, url, location, field, skills, skillEvidence, cueSource, feedState: 'seen', lastSeenAt: s.collectedAt })));
// The final exclusion manifest also includes titles from all previous studies.
// Apply this conservative check before scoring any held-out plans.
const sets = Object.fromEntries(Object.entries(exclusions).map(([key, values]) => [key, new Set(values)]));
const jobs = candidates.filter(job => {
  const id = digest(idKey(job.id)), url = digest(job.url), pair = digest(pairKey(job));
  if (sets.indexIds.has(id) || sets.indexUrls.has(url) || sets.indexPairs.has(pair) ||
      sets.priorTitles.has(digest(titleKey(job.title)))) return false;
  sets.indexIds.add(id); sets.indexUrls.add(url); sets.indexPairs.add(pair);
  return true;
});
assertDisjoint(jobs, exclusions);
const fixture = { collectedAt: samples.at(-1).collectedAt, requests: samples.reduce((n,s) => n+s.requests, 0),
  sources: samples.flatMap(s => s.sources), privateSnapshotSha256: await Promise.all(inputs.map(async p => digest(await readFile(p)))),
  additionalExcludedAtFreeze: candidates.length - jobs.length, exclusions, jobs };
await writeFile(output, JSON.stringify(fixture) + '\n', { flag: 'wx' });
console.log('Frozen postings:', jobs.length);
