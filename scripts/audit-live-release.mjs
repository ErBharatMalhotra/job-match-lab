import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile } from 'node:fs/promises';

const run = promisify(execFile);
const args = process.argv.slice(2);
const revision = args[args.indexOf('--revision') + 1];
const output = args[args.indexOf('--output') + 1];
if (!args.includes('--revision') || !/^[a-f0-9]{40}$/.test(revision || '') ||
    !args.includes('--output') || !output || output.startsWith('--')) {
  throw new Error('Supply --revision <full SHA> and --output <report path>.');
}
const target = process.env.APP_URL || 'https://job-match-lab.pages.dev/';
const url = new URL(target);
if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
  throw new Error('Use a public HTTPS deployment URL without credentials or query parameters.');
const env = { ...process.env, APP_URL:target };
delete env.TEST_REFERENCE_TIME;
const checks = [];
const commands = [
  ['deployed revision and assets', ['scripts/verify-live-build.mjs', '--revision', revision, '--once']],
  ['ATS, practice and executable lab', ['scripts/bank-ats-check.mjs']],
  ['private backup and restore', ['scripts/workspace-backup-check.mjs']],
  ['deployed revision and assets after browser checks', ['scripts/verify-live-build.mjs', '--revision', revision, '--once']]
];
for (const [name, command] of commands) {
  const started = Date.now();
  try {
    const { stdout } = await run(process.execPath, command, { env, timeout:180000, maxBuffer:1024 * 1024 });
    const verification = command[0].endsWith('verify-live-build.mjs')
      ? JSON.parse(stdout.trim().split(/\r?\n/).at(-1)) : null;
    if (verification && (!verification.verified || verification.revision !== revision))
      throw new Error('Revision was not verified.');
    checks.push({ name, status:'passed', durationMs:Date.now() - started,
      ...(verification ? { verifiedAssets:verification.verifiedAssets, sha256:verification.sha256 } : {}) });
  } catch {
    // Do not publish browser output, environment variables or local paths.
    checks.push({ name, status:'failed', durationMs:Date.now() - started });
    break;
  }
}
const passed = checks.length === commands.length && checks.every(check => check.status === 'passed');
const report = { generatedAt:new Date().toISOString(), revision, target:url.origin + url.pathname,
  method:'Production asset hashes and isolated synthetic browser workflows',
  limitation:'No human participants, real applications or hiring outcomes. Browser checks use local synthetic data.',
  passed, checks };
await writeFile(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ passed, checks:checks.length }));
if (!passed) process.exitCode = 1;
