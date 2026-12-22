import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { classifyField } from '../src/lib/fields.js';
import { classifySkillEvidence, extractSkills, normalizeText } from '../src/lib/matching.js';

const [input, output] = process.argv.slice(2);
if (!input?.startsWith('.evidence-private/') || !output) throw new Error('Supply a private snapshot and a new fixture path');
const bytes = await readFile(input);
const sample = JSON.parse(bytes);
const index = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const titles = new Set(index.jobs.map(job => job.title.trim().toLowerCase()));
const seen = new Set(index.jobs.map(job => String(job.id).replace(/^himalayas:/, '')));
const jobs = [];
for (const job of sample.jobs) {
  const id = String(job.id).replace(/^himalayas:/, '');
  const title = job.title.trim();
  if (seen.has(id) || titles.has(title.toLowerCase())) continue;
  seen.add(id);
  titles.add(title.toLowerCase());
  const description = normalizeText(job.description);
  jobs.push({ id, title, url: job.url, source: 'Himalayas', location: job.location,
    field: classifyField(title), skills: extractSkills(title + ' ' + description),
    skillEvidence: classifySkillEvidence(description, title),
    feedState: 'seen', lastSeenAt: sample.collectedAt });
}
const fixture = { collectedAt: sample.collectedAt, source: sample.source,
  privateSnapshotSha256: createHash('sha256').update(bytes).digest('hex'),
  selection: sample.selection, requests: sample.requests, collected: sample.jobs.length,
  excludedIndexedOrRepeated: sample.jobs.length - jobs.length, jobs };
await writeFile(output, JSON.stringify(fixture, null, 2) + '\n', { flag: 'wx' });
console.log('Frozen fresh posting metadata:', jobs.length);
