import { readFile } from 'node:fs/promises';
import { auditFeedSnapshot } from '../src/lib/feed-audit.js';

const snapshot = JSON.parse(await readFile(new URL('../src/data/jobs.json', import.meta.url), 'utf8'));
const report = auditFeedSnapshot(snapshot);
console.log(JSON.stringify(report, null, 2));
if (!report.healthy) process.exitCode = 1;
