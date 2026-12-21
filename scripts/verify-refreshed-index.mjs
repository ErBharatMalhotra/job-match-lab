import { readFile, appendFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { verifyRefreshedIndex } from '../src/lib/refresh-verification.js';

const previous = JSON.parse(execFileSync('git', ['show', 'HEAD:src/data/jobs.json'], { encoding: 'utf8', maxBuffer: 30 * 1024 * 1024 }));
const current = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const result = verifyRefreshedIndex(previous, current);
console.log(JSON.stringify({ generatedAt: current.generatedAt, ...result }, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY,
  '## Refreshed index verification\n\n' + JSON.stringify({ generatedAt: current.generatedAt, ...result }, null, 2).split('\n').map(line => '    ' + line).join('\n') + '\n');
if (!result.valid) process.exitCode = 1;
