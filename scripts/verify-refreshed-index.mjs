import { readFile, appendFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { verifyRefreshedIndex } from '../src/lib/refresh-verification.js';
import { sourceHealth } from '../src/lib/feed-audit.js';

const previous = JSON.parse(execFileSync('git', ['show', 'HEAD:src/data/jobs.json'], { encoding: 'utf8', maxBuffer: 30 * 1024 * 1024 }));
const current = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const result = verifyRefreshedIndex(previous, current);
const priorFailures = new Set(previous.sourceStatus.filter(s => s.state === 'failed').map(s => s.source));
for (const row of sourceHealth(current, Date.parse(current.generatedAt))) {
  if (row.state !== 'failed' || !priorFailures.has(row.source)) continue;
  const warning = [row.source, row.issue, row.retained + ' retained records',
    'last success ' + (row.lastSuccessAt || 'unknown')].join(' | ').replace(/[\r\n%]/g, ' ');
  console.warn('::warning title=Repeated feed failure::' + warning);
}
console.log(JSON.stringify({ generatedAt: current.generatedAt, ...result }, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY,
  '## Refreshed index verification\n\n' + JSON.stringify({ generatedAt: current.generatedAt, ...result }, null, 2).split('\n').map(line => '    ' + line).join('\n') + '\n');
if (!result.valid) process.exitCode = 1;
