import { readFile, writeFile } from 'node:fs/promises';
import { groupListings } from '../src/lib/listings.js';
import { jobField } from '../src/lib/fields.js';
import { postingFreshness } from '../src/lib/freshness.js';

// A new study needs a new output path and a separately reviewed report.
const output = process.argv[2];
if (!output) throw new Error('Supply a new fixture path');
const snapshot = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const now = Date.parse(snapshot.generatedAt);
const jobs = groupListings(snapshot.jobs, now)
  .filter(job => postingFreshness(job, now) === 'recent' && job.source !== 'Remote First Jobs')
  .map(({ id, title, source, url, location, skills, skillEvidence, feedState, lastSeenAt, ...rest }) => ({
    id, title, source, url, location, field: jobField({ ...rest, title }), skills, skillEvidence, feedState, lastSeenAt
  }));
await writeFile(output, JSON.stringify({ snapshotAt: snapshot.generatedAt, jobs }) + '\n', { flag: 'wx' });
console.log('Frozen grouped postings:', jobs.length);
