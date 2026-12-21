import { readFile } from 'node:fs/promises';
import { auditFeedSnapshot, sourceHealth } from '../src/lib/feed-audit.js';

const snapshot = JSON.parse(await readFile(new URL('../src/data/jobs.json', import.meta.url), 'utf8'));
const report = auditFeedSnapshot(snapshot);
console.log(JSON.stringify({ ...report, sources: sourceHealth(snapshot).filter(source => source.state !== 'ok') }, null, 2));
// A successful but partial refresh is visible in the report. An overdue or
// unusable index fails the check so the scheduled workflow can notify maintainers.
if (!report.healthy || report.indexState !== 'current') process.exitCode = 1;
