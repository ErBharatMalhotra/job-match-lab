import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const arg = name => process.argv.includes(name) ? process.argv[process.argv.indexOf(name)+1] : undefined;
const hash = value => createHash('sha256').update(value).digest('hex');
const canonical = value => value.toString('utf8').replace(/\r\n/g,'\n');
const study = arg('--study') || 'confirmation';
if (!['confirmation','holdout','final'].includes(study)) throw new Error('Unknown study');
const labelsBytes = await readFile(`evidence/benchmarks/skill-${study}-cases.json`);
const labels = JSON.parse(labelsBytes);
const snapshot = await readFile(arg('--snapshot') || `.evidence-private/skill-${study}-20261220.json`);
if (hash(snapshot) !== labels.snapshotSha256) throw new Error('Snapshot mismatch');
const baselineCommit = labels.baselineCommit;
const candidateCommit = execFileSync('git',['rev-parse',arg('--candidate') || 'HEAD'],{encoding:'utf8'}).trim();
const loadMatcher = async commit => {
  const source = canonical(execFileSync('git',['show',`${commit}:src/lib/matching.js`]));
  const fields = pathToFileURL(resolve('src/lib/fields.js')).href;
  const moduleSource = source.replace("from './fields.js'", `from '${fields}'`);
  return { sha256: hash(source), matcher: await import('data:text/javascript;base64,'+Buffer.from(moduleSource).toString('base64')) };
};
const baseline = await loadMatcher(baselineCommit), candidate = await loadMatcher(candidateCommit);
const jobs = new Map(JSON.parse(snapshot).jobs.map(job=>[job.id,job]));
const results = labels.cases.flatMap(row => {
  const job=jobs.get(row.id); if (!job) throw new Error('Missing job');
  const description=candidate.matcher.normalizeText(job.description);
  const before=baseline.matcher.classifySkillEvidence(description,job.title);
  const after=candidate.matcher.classifySkillEvidence(description,job.title);
  return Object.entries(row.expected).map(([skill,expected])=>({id:row.id,board:row.board,skill,expected,
    before:before[skill]||'missing',after:after[skill]||'missing'}));
});
const summarize = key => {
  const perClass = Object.fromEntries(['required','preferred','mentioned','missing'].map(label=>{
    const support=results.filter(r=>r.expected===label).length, predicted=results.filter(r=>r[key]===label).length;
    const tp=results.filter(r=>r.expected===label&&r[key]===label).length;
    return [label,{support,predicted,truePositive:tp,precision:predicted?tp/predicted:null,recall:support?tp/support:null}];
  }));
  return {correct:results.filter(r=>r.expected===r[key]).length,total:results.length,perClass};
};
const report={schemaVersion:1,study,baselineCommit,candidateCommit,baselineMatcherSha256:baseline.sha256,
  candidateMatcherSha256:candidate.sha256,snapshotSha256:hash(snapshot),labelsSha256:hash(canonical(labelsBytes)),
  scope:`${labels.cases.length} postings, ${new Set(labels.cases.map(c=>c.board)).size} boards. Selected assistant-labeled cues.`,
  limitations:'Small nonrepresentative sample. No independent human adjudication. Earlier studies informed development and are regression checks. Final labels were frozen before final candidate evaluation.',
  baseline:summarize('before'),candidate:summarize('after'),results};
if (arg('--output')) await writeFile(arg('--output'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({study,baseline:report.baseline,candidate:report.candidate,errors:results.filter(r=>r.after!==r.expected)},null,2));
