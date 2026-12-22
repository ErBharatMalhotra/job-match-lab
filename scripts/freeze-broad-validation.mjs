import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { digest, idKey, pairKey, titleKey } from './lib/validation-provenance.mjs';

const [input, output] = process.argv.slice(2);
if (!input?.startsWith('.evidence-private/') || !output) throw new Error('Supply a private input and new fixture path');
const bytes = await readFile(input);
const snapshot = JSON.parse(bytes);
// Audit overlap with earlier private study samples after collection.
const priorFiles = ['decision-review-20261221.json', 'heldout-snapshot.json',
  'judging-fresh-20261222.json', 'planner-audit-20261220.json',
  'qualification-followup-20261221.json', 'skill-final-20261220.json',
  'skill-holdout-20261220.json', 'skill-confirmation-20261220.json',
  'external-validation-deduplicated.json'];
const indexBytes = await readFile('src/data/jobs.json');
const index = JSON.parse(indexBytes);
const key = titleKey;
const priorIds = new Set(), priorUrls = new Set(), priorTitles = new Set(), priorHashes = [];
for (const file of priorFiles) {
  let data;
  try { data = await readFile('.evidence-private/' + file); }
  catch (error) { throw new Error('Missing required prior-study input: ' + file, { cause: error }); }
  const prior = JSON.parse(data);
  for (const job of prior.jobs || []) {
    if (job.id) priorIds.add(idKey(job.id));
    if (job.url) priorUrls.add(job.url);
    if (job.title) priorTitles.add(key(job.title));
  }
  priorHashes.push(createHash('sha256').update(data).digest('hex'));
}
const accepted = snapshot.jobs.filter(job => !priorIds.has(idKey(job.id)) &&
  !priorUrls.has(job.url) && !priorTitles.has(key(job.title)));
// Descriptions and company names stay private. Source links support attribution.
const jobs = accepted.map(({ id, source, company, title, url, location, field, skills, skillEvidence, publishedAt }) => ({
  id, source, company, title, url, location, field, skills, skillEvidence, publishedAt,
  feedState: 'seen', lastSeenAt: snapshot.collectedAt
}));
const hashes = values => [...new Set(values.filter(Boolean).map(digest))].sort();
const exclusions = {
  indexIds: hashes(index.jobs.map(j => idKey(j.id))),
  indexUrls: hashes(index.jobs.map(j => j.url)),
  indexPairs: hashes(index.jobs.map(pairKey)),
  priorIds: hashes([...priorIds]), priorUrls: hashes([...priorUrls]), priorTitles: hashes([...priorTitles])
};
const fixture = { collectedAt: snapshot.collectedAt, startedAt: snapshot.startedAt,
  indexSnapshotSha256: createHash('sha256').update(indexBytes).digest('hex'),
  privateSnapshotSha256: createHash('sha256').update(bytes).digest('hex'),
  requests: snapshot.requests, sources: snapshot.sources,
  priorStudyAudit: { excluded: snapshot.jobs.length - jobs.length, snapshotSha256: priorHashes },
  exclusions, jobs };
await writeFile(output, JSON.stringify(fixture) + '\n', { flag: 'wx' });
console.log('Frozen posting metadata:', jobs.length);
