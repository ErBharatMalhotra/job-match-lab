import { readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { normalizeText } from '../src/lib/matching.js';
const output = process.argv[2];
if (!output?.startsWith('.evidence-private/')) throw new Error('Supply a new private output path');
const read = async p => JSON.parse(await readFile(p, 'utf8'));
const paths = ['src/data/jobs.json','evidence/benchmarks/broad-validation-fixture.json',
  'evidence/benchmarks/fresh-transfer-fixture.json','evidence/benchmarks/resilience-holdout-fixture.json',
  '.evidence-private/quality-cues-20261222.json','.evidence-private/quality-cues-himalayas-20261222.json','.evidence-private/quality-followup-20261222.json'];
const previous = (await Promise.all(paths.map(read))).flatMap(d => d.jobs);
for (const file of await readdir('.evidence-private')) {
  if (!file.endsWith('.json') || !/^(heldout|external-validation|planner-audit|skill-|decision-review|quality-)/.test(file)) continue;
  const data = await read('.evidence-private/' + file);
  previous.push(...(data.jobs || []));
}
const titles = new Set(previous.map(j => String(j.title || '').trim().toLowerCase()));
const urls = new Set(previous.map(j => j.url).filter(Boolean));
const queries = ['project manager','customer support specialist','data engineer','educator','marketing specialist','compliance analyst'];
const jobs = [], failures = [];
const signature = s => { const w = s.toLowerCase().match(/[a-z0-9]+/g) || [];
  return new Set(w.slice(0,-4).map((_,i) => w.slice(i,i+5).join(' '))); };
const signatures = previous.filter(j => j.description).map(j => signature(j.description));
function similar(sig) {
  return signatures.some(other => {
    let n=0; for (const word of sig) if (other.has(word)) n++;
    return n / Math.max(1, sig.size + other.size - n) >= 0.65;
  });
}
for (const query of queries) {
  await new Promise(resolve => setTimeout(resolve, 2000));
  try {
    const url = new URL('https://himalayas.app/jobs/api/search');
    for (const [key,value] of Object.entries({q:query,sort:'recent',ai_training:'hide',page:'1'})) url.searchParams.set(key,value);
    const response = await fetch(url,{signal:AbortSignal.timeout(30000),headers:{'User-Agent':'JobMatchLab-Validation/1.0'}});
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data.jobs)) throw new Error('Invalid response');
    let count = 0;
    for (const job of data.jobs) {
      if (count >= 2) break;
      const title = String(job.title || '').trim(), url = job.applicationLink || job.guid;
      if (!job.guid || !title || !url || !job.description || titles.has(title.toLowerCase()) || urls.has(url) || urls.has(job.guid)) continue;
      const description = normalizeText(job.description), sig = signature(description);
      if (!description || similar(sig)) continue;
      titles.add(title.toLowerCase()); urls.add(url); urls.add(job.guid); signatures.push(sig);
      jobs.push({id:job.guid, title, url, location:(job.locationRestrictions || []).join(', ') || 'Unspecified',
        description, query, source:'Himalayas'}); count++;
    }
    console.log(query, count);
  } catch(error) { failures.push({query,error:error.message}); console.log(query,error.message); }
}
const matcherSha256 = createHash('sha256').update(await readFile('src/lib/matching.js')).digest('hex');
await writeFile(output, JSON.stringify({collectedAt:new Date().toISOString(), matcherSha256, source:'Himalayas',
  queries, failures, selection:'Up to two unseen postings per fixed query; titles, URLs and near duplicates excluded.',jobs},null,2)+'\n',{flag:'wx'});
console.log('Frozen verification:',jobs.length);
