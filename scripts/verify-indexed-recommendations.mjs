import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createFeedRequester } from '../src/lib/feed-request-policy.js';
import { readFeedJson } from '../src/lib/feed-response.js';
import { fromHimalayas, fromJobicy, fromRemotive, fromRemoteOK } from '../src/lib/adapters.js';
import { classifySkillEvidence, extractSkills } from '../src/lib/matching.js';

const hash = value => createHash('sha256').update(value).digest('hex');
const output = 'evidence/benchmarks/indexed-recommendation-verification.json';
const privatePath = '.evidence-private/indexed-recommendation-verification.json';
const replay = process.argv.includes('--replay-private');
const saved = replay ? JSON.parse(readFileSync(privatePath, 'utf8')) : null;
const collectedAt = saved?.collectedAt || new Date().toISOString();
const revision = saved?.revision || JSON.parse(readFileSync('evidence/benchmarks/coverage-recommendation-audit.json', 'utf8')).revision;
const raw = execFileSync('git', ['show', revision + ':src/data/jobs.json'], { maxBuffer:30_000_000 });
const index = JSON.parse(raw);
const indexed = new Map(index.jobs.map(job => [job.id, job]));
const observations = saved?.observations || [];
const sources = saved?.sources || [];
if (!replay) {
  const get = createFeedRequester({ maxPerHost:4, previousStatuses:index.sourceStatus,
    headers:{ 'User-Agent':'JobMatchLab/1.0 (bounded recommendation verification)', Accept:'application/json' } });
  const feeds = [
    ['Remote OK', 'https://remoteok.com/api', data => data.filter(j => j.id && j.position).map(fromRemoteOK)],
    ['Jobicy', 'https://jobicy.com/api/jobs?count=100', data => data.jobs.map(fromJobicy)],
    ['Remotive', 'https://remotive.com/api/remote-jobs', data => data.jobs.map(fromRemotive)],
    ...['project manager','management analyst','business intelligence'].map(q =>
      ['Himalayas', 'https://himalayas.app/jobs/api/search?q=' + encodeURIComponent(q) + '&sort=recent',
        data => data.jobs.map(fromHimalayas)])
  ];
  const seen = new Set();
  for (const [source, url, adapt] of feeds) {
    try {
      const jobs = adapt(await readFeedJson(await get(url))).filter(Boolean);
      let matched = 0;
      for (const job of jobs) {
        const original = indexed.get(job.id);
        if (!original || seen.has(job.id)) continue;
        seen.add(job.id); matched++;
        observations.push({ id:job.id, title:job.title, description:job.description });
      }
      sources.push({ source, returned:jobs.length, matched, status:'ok' });
    } catch (error) {
      sources.push({ source, status:'failed', error:String(error.message).slice(0, 80) });
    }
  }
  mkdirSync('.evidence-private', { recursive:true });
  writeFileSync(privatePath, JSON.stringify({ revision, collectedAt, sources, observations }, null, 2), { flag:'wx' });
}
const rows = observations.map(observation => {
  const job = indexed.get(observation.id);
  if (!job) throw new Error('Unknown indexed observation');
  const descriptionHash = hash(observation.description || '');
  const sameVersion = !!job.descriptionHash && job.descriptionHash === descriptionHash;
  const extracted = extractSkills(observation.title + ' ' + (observation.description || ''));
  const cues = classifySkillEvidence(observation.description || '', observation.title);
  return { id:job.id, source:job.source, url:job.url, sameVersion, descriptionHash,
    skills:job.skills.map(skill => ({ skill, foundInCurrentText:extracted.includes(skill),
      indexedCue:job.skillEvidence?.[skill] || null, currentCue:cues[skill] || null })) };
});
const same = rows.filter(row => row.sameVersion);
const report = { revision, indexSha256:hash(raw), collectedAt, sources,
  summary:{ matched:rows.length, sameVersion:same.length, changedOrUnverifiable:rows.length - same.length,
    sameVersionSkillChecks:same.reduce((n, row) => n + row.skills.length, 0),
    sameVersionMissing:same.reduce((n, row) => n + row.skills.filter(s => !s.foundInCurrentText).length, 0),
    sameVersionCueDisagreements:same.reduce((n, row) => n + row.skills.filter(s => s.indexedCue !== s.currentCue).length, 0) },
  rows, limitation:'Machine consistency with fetched source text is not independent semantic validation. Changed versions are excluded from same-version totals. Original descriptions remain private.' };
if (replay && !process.argv.includes('--write-report')) {
  const existing = JSON.parse(readFileSync(output, 'utf8'));
  if (JSON.stringify(report) !== JSON.stringify(existing)) throw new Error('Verification report differs');
} else writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ sources, summary:report.summary }, null, 2));
