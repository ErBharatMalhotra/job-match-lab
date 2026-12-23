import { readFile, writeFile, appendFile } from 'node:fs/promises';
import { boardCheckUrl, validBoardPayload, selectBoardChecks } from '../src/lib/board-discovery.js';
import { createFeedRequester } from '../src/lib/feed-request-policy.js';

const file = 'config/discovered-boards.json';
const queue = JSON.parse(await readFile(file, 'utf8'));
const selected = selectBoardChecks(queue.candidates);
const request = createFeedRequester({ maxPerHost:3, headers:{ Accept:'application/json',
  'User-Agent':'JobMatchLab-source-discovery' } });
const blocked = new Set(), results = [];
async function boundedJson(response) {
  if (Number(response.headers.get('content-length') || 0) > 4000000) {
    await response.body?.cancel(); throw new Error('Response too large');
  }
  const reader = response.body.getReader(), chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4000000) { await reader.cancel(); throw new Error('Response too large'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
for (const board of selected) {
  const url = boardCheckUrl(board.provider, board.slug);
  if (!url || blocked.has(board.provider)) continue;
  let state;
  try {
    const data = await boundedJson(await request(url, { redirect:'error' }));
    state = validBoardPayload(board.provider, data) ? 'reachable' : 'unexpected_response';
  } catch (error) {
    const code = error.message.match(/HTTP (\d{3})/)?.[1];
    state = code ? 'http_' + code : 'unconfirmed';
    if (['403', '429', '503'].includes(code) || error.retryAt) blocked.add(board.provider);
  }
  board.endpointCheck = { at:new Date().toISOString(), state };
  results.push({ provider:board.provider, slug:board.slug, state });
}
const summary = { checked:results.length, reachable:results.filter(r => r.state === 'reachable').length,
  other:results.filter(r => r.state !== 'reachable').length };
console.log(JSON.stringify(summary, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY,
  '## Board endpoint checks\n\n' + JSON.stringify(summary) + '\n');
if (process.argv.includes('--write') && results.length) await writeFile(file, JSON.stringify(queue, null, 2) + '\n');
