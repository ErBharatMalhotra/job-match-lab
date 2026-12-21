import { readFile, appendFile } from 'node:fs/promises';
import { canonicalHash, findAppScript, findIndexAsset } from '../src/lib/live-index-verification.js';

const base = 'https://job-match-lab.pages.dev';
const expected = canonicalHash(await readFile('src/data/jobs.json', 'utf8'));
const once = process.argv.includes('--once');
const attempts = once ? 1 : 20;
async function get(path) {
  const url = new URL(path, base);
  if (url.origin !== base) throw new Error('Unexpected asset origin');
  url.searchParams.set('verify', String(Date.now()));
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.text();
}
let matched = false;
for (let attempt = 1; attempt <= attempts; attempt++) {
  try {
    const script = findAppScript(await get('/'));
    if (!script) throw new Error('App script unavailable');
    const asset = findIndexAsset(await get(script));
    if (!asset) throw new Error('Index asset unavailable');
    const text = await get(asset);
    const actual = canonicalHash(text);
    if (actual !== expected) throw new Error('Production index has a different hash');
    const index = JSON.parse(text);
    console.log(JSON.stringify({ verified: true, generatedAt: index.generatedAt, postings: index.jobs?.length, sha256: actual }));
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY,
      '## Production index verified\n\nSnapshot: ' + index.generatedAt + '\n\nSHA-256: `' + actual + '`\n');
    matched = true; break;
  } catch (error) {
    console.log('Attempt ' + attempt + '/' + attempts + ': ' + error.message);
    if (attempt < attempts) await new Promise(resolve => setTimeout(resolve, 30000));
  }
}
if (!matched) {
  console.error('Production index did not match the committed snapshot within the verification window.');
  process.exitCode = 1;
}
