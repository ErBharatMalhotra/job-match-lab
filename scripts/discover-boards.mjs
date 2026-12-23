import { readFile, writeFile, appendFile } from 'node:fs/promises';
import { extractBoardLeads, mergeBoardLeads } from '../src/lib/board-discovery.js';

const queueFile = 'config/discovered-boards.json';
const previous = JSON.parse(await readFile(queueFile, 'utf8'));
const registry = JSON.parse(await readFile('config/company-boards.json', 'utf8'));
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
const headers = { Accept:'application/vnd.github+json', 'User-Agent':'JobMatchLab-source-discovery',
  'X-GitHub-Api-Version':'2022-11-28', ...(token ? { Authorization:'Bearer ' + token } : {}) };
const queries = ['boards.greenhouse.io', 'jobs.lever.co', 'jobs.ashbyhq.com', 'jobs.smartrecruiters.com'];
const discoveries = [], issues = [];
let searches = 0, repositoriesRead = 0;
const visited = new Set();
async function api(path) {
  const response = await fetch('https://api.github.com' + path, { headers, redirect:'error', signal:AbortSignal.timeout(20000) });
  if (!response.ok) {
    const error = new Error('GitHub HTTP ' + response.status);
    error.limited = response.status === 429 || response.status === 403;
    throw error;
  }
  return response.json();
}
// Always inspect the newest results and rotate through five older pages.
const rotatingPage = 2 + Math.floor(Date.now() / 86400000) % 5;
const searchesToRun = [
  ...queries.flatMap(host => [1, rotatingPage].map(page => ({ host, page }))),
  ...queries.map(host => ({ host, page:1, startup:true }))
];
for (const [index, { host, page, startup }] of searchesToRun.entries()) {
  if (index) await new Promise(resolve => setTimeout(resolve, 2200));
  try {
    const url = new URLSearchParams({ q:'"' + host + '"' + (startup ? ' "Y Combinator"' : '') + ' in:readme is:public archived:false',
      sort:'updated', order:'desc', per_page:'4', page:String(page) });
    const data = await api('/search/repositories?' + url);
    if (!Array.isArray(data.items)) throw new Error('Invalid search response');
    searches++;
    if (data.incomplete_results) issues.push(host + ': incomplete search results');
    for (const repo of data.items.slice(0, 4)) {
      const full = repo.full_name;
      if (typeof full !== 'string' || !/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(full) || visited.has(full.toLowerCase())) continue;
      visited.add(full.toLowerCase());
      try {
        const readme = await api('/repos/' + full + '/readme');
        if (readme.encoding !== 'base64' || typeof readme.content !== 'string' || readme.size > 1000000) continue;
        repositoriesRead++;
        const text = Buffer.from(readme.content, 'base64').toString('utf8');
        for (const board of extractBoardLeads(text).slice(0, 100))
          discoveries.push({ board, repository:'https://github.com/' + full });
      } catch (error) {
        issues.push(full + ': ' + error.message);
        if (error.limited) throw error;
      }
    }
  } catch (error) {
    issues.push(host + ': ' + error.message);
    if (error.limited) break;
  }
}
if (!searches) throw new Error('No GitHub searches succeeded. ' + issues.join('; '));
const now = new Date().toISOString();
const candidates = mergeBoardLeads(previous, discoveries, registry, now);
const oldKeys = new Set((previous.candidates || []).map(b => (b.provider + ':' + b.slug).toLowerCase()));
const added = candidates.filter(b => !oldKeys.has((b.provider + ':' + b.slug).toLowerCase())).length;
const report = { lastScan:{ at:now, searches, repositoriesRead, issues }, candidates };
const summary = { searches, repositoriesRead, added, pending:candidates.length, issues };
console.log(JSON.stringify(summary, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY,
  '## Source discovery\n\n' + JSON.stringify(summary, null, 2).split('\n').map(line => '    ' + line).join('\n') + '\n');
if (process.argv.includes('--write')) await writeFile(queueFile, JSON.stringify(report, null, 2) + '\n');
