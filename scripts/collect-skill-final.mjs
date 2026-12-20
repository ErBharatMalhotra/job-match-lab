import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { normalizeText } from '../src/lib/matching.js';

const output = process.argv[2];
if (!output?.startsWith('.evidence-private/')) throw new Error('Provide a new private snapshot path.');
const readJson = async path => JSON.parse(await readFile(path, 'utf8'));
const index = await readJson('src/data/jobs.json');
const seen = new Set(index.jobs.map(job => job.title.trim().toLowerCase()));
for (const path of ['.evidence-private/heldout-snapshot.json', '.evidence-private/external-validation-deduplicated.json', '.evidence-private/planner-audit-20261220.json', '.evidence-private/skill-holdout-20261220.json', '.evidence-private/skill-confirmation-20261220.json']) {
  try { for (const job of (await readJson(path)).jobs) seen.add(job.title.trim().toLowerCase()); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
const boards = ['stripe', 'datadog', 'cloudflare', 'intercom', 'databricks', 'snowflake', 'twilio'];
const jobs = [], failures = [], signatures = [];
const signature = text => { const words = text.toLowerCase().match(/[a-z0-9]+/g) || []; return new Set(words.slice(0,-4).map((_,i) => words.slice(i,i+5).join(' '))); };
const similar = set => signatures.some(other => { let n=0; for (const word of set) if (other.has(word)) n++; return n / Math.max(1,set.size+other.size-n) >= 0.65; });
for (const board of boards) {
  await new Promise(resolve => setTimeout(resolve, 1500));
  try {
    const response = await fetch(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data.jobs)) throw new Error('Unexpected response');
    let count=0;
    for (const job of [...data.jobs].sort((a,b) => b.id-a.id)) {
      if (count >= 2) break;
      const title=String(job.title || '').trim(), location=String(job.location?.name || '');
      if (!job.id || !title || !job.content || !job.absolute_url || seen.has(title.toLowerCase()) || !/remote|distributed|anywhere|worldwide/i.test(title+' '+location)) continue;
      const description=normalizeText(job.content), sig=signature(description);
      if (!description || similar(sig)) continue;
      seen.add(title.toLowerCase()); signatures.push(sig);
      jobs.push({ id: String(job.id), board, title, location, url: job.absolute_url, description }); count++;
    }
    console.log(board, count);
  } catch(error) { failures.push({board,error:error.message}); console.log(board,error.message); }
}
if (jobs.length < 9) throw new Error('Insufficient sample');
const matcherSha256=createHash('sha256').update(await readFile('src/lib/matching.js')).digest('hex');
const snapshot={collectedAt:new Date().toISOString(), baselineCommit:execFileSync('git',['rev-parse','main'],{encoding:'utf8'}).trim(), matcherSha256,
  source:'Greenhouse public Job Board API', boards, failures,
  selection:'Up to two remote-labelled postings per board in descending ID order, excluding previously indexed or reviewed titles and near duplicates (5-word shingle Jaccard >= 0.65).',jobs};
await writeFile(output,JSON.stringify(snapshot,null,2)+'\n',{flag:'wx'});
console.log('Frozen',jobs.length,'postings.');
