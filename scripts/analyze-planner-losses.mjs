import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const read = async p => JSON.parse(await readFile(p, 'utf8'));
const report = await read('evidence/benchmarks/broad-validation.json');
const fixture = await read('evidence/benchmarks/broad-validation-fixture.json');
const jobs = new Map(fixture.jobs.map(j => [j.id,j]));
const hash = obj => createHash('sha256').update(JSON.stringify(obj)).digest('hex');
function analyze(key) {
  const losses = report.results.filter(r => r.status === 'evaluated' && r.plannerIds.length < r[key].length);
  const sourceCounts = {}, fieldCounts = {}, lostIds = new Set(), gainedIds = new Set();
  let lostOccurrences = 0, gainedOccurrences = 0;
  const examples = [];
  for (const r of losses) {
    fieldCounts[r.field] = (fieldCounts[r.field] || 0) + 1;
    const lost = r[key].filter(id => !r.plannerIds.includes(id));
    const gained = r.plannerIds.filter(id => !r[key].includes(id));
    lostOccurrences += lost.length; gainedOccurrences += gained.length;
    for (const id of lost) {
      if (!jobs.has(id)) throw new Error('Missing fixture posting');
      lostIds.add(id);
      const source = jobs.get(id).source;
      sourceCounts[source] = (sourceCounts[source] || 0) + 1;
    }
    for (const id of gained) gainedIds.add(id);
    if (examples.length < 3 && !examples.some(e => e.field === r.field && e.country === r.country)) {
      examples.push({field:r.field,country:r.country,basis:r.basis,costModel:r.costModel,budget:r.budget,
        plannerSkills:r.plannerSkills,baselineSkills:r[key === 'frequencyIds' ? 'frequencySkills' : 'cheapestSkills'],
        lost:lost.slice(0,3).map(id => {
          const j=jobs.get(id); return {id,title:j.title,source:j.source,url:j.url,skillEvidence:j.skillEvidence};
        }),gainedCount:gained.length});
    }
  }
  return {lossScenarios:losses.length,fields:fieldCounts,lostOccurrences,gainedOccurrences,
    distinctLostPostings:lostIds.size,distinctGainedPostings:gainedIds.size,lostOccurrencesBySource:sourceCounts,examples};
}
const frequency=analyze('frequencyIds'), cheapest=analyze('cheapestIds');
if (frequency.lossScenarios !== report.summary.versusFrequency.worse ||
    cheapest.lossScenarios !== report.summary.versusCheapest.worse) throw new Error('Loss totals disagree');
const result = {scope:'Post hoc analysis of frozen broad validation. Scenarios overlap and postings repeat. Counts are not independent outcomes. Examples illustrate differences, not causal explanations.',
  reportSha256:hash(report),fixtureSha256:hash(fixture),frequency,cheapest};
const content=JSON.stringify(result,null,2)+'\n', path='evidence/benchmarks/planner-loss-analysis.json';
if (process.argv.includes('--check')) {
  if ((await readFile(path,'utf8')).replace(/\r\n/g,'\n') !== content) throw new Error('Loss analysis is out of date');
} else await writeFile(path,content);
console.log(JSON.stringify({frequency:frequency.lossScenarios,cheapest:cheapest.lossScenarios,
  distinctLost:[frequency.distinctLostPostings,cheapest.distinctLostPostings]}));
