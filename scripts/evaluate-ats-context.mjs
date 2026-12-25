import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { analyzeAts, appendConfirmedSkill } from '../src/lib/ats-check.js';

const revision = '3ae6626eff73dd63750baf043bd5c21c5f3513a7';
const original = path => execFileSync('git', ['show', revision + ':' + path], { encoding:'utf8' }).replace(/\r\n/g, '\n');
// Load the baseline and its local dependencies from the same frozen commit.
const modules = new Map();
function baselineUrl(name) {
  if (modules.has(name)) return modules.get(name);
  let source = original('src/lib/' + name + '.js');
  source = source.replace(/from '\.\/([a-z-]+)\.js'/g, (_, dependency) => "from '" + baselineUrl(dependency) + "'");
  const url = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
  modules.set(name, url);
  return url;
}
const baseline = await import(baselineUrl('ats-check'));
const cases = [
  ['without', 'Built Python tools without SQL experience', ['Python'], ['SQL']],
  ['intervening', 'Not currently proficient in Python', [], ['Python']],
  ['know', 'I do not know Python', [], ['Python']],
  ['reverse', 'Python experience: none', [], ['Python']],
  ['learning', 'Learning how to use Python', [], ['Python']],
  ['denial-list', 'No Python experience or SQL knowledge', [], ['Python','SQL']],
  ['comma-assertion', 'No experience with Python, SQL is my main language', ['SQL'], ['Python']],
  ['and-assertion', 'No experience with Python and have SQL experience', ['SQL'], ['Python']],
  ['experience-assertion', 'Learning Python and experienced in SQL', ['SQL'], ['Python']],
  ['machine-learning', 'Built machine learning models using Python', ['Python'], []],
  ['learning-platform', 'Built a learning platform using SQL', ['SQL'], []],
  ['separate-positive', 'Learning Python; built Python services', ['Python'], []]
];
function evaluate(api) {
  const results = cases.map(([id, resume, present, absent]) => {
    const rows = api.analyzeAts({ resume, description:'Python, SQL' }).rows;
    return { id, passed:present.every(s => rows.find(r => r.skill === s)?.present === true) &&
      absent.every(s => rows.find(r => r.skill === s)?.present === false) };
  });
  for (const [skill, description] of [['Go','Go programming'], ['Spring','Spring framework']]) {
    const text = api.appendConfirmedSkill('', skill, [skill]);
    results.push({ id:'insert-' + skill, passed:api.analyzeAts({ resume:text, description }).rows[0]?.present === true &&
      api.appendConfirmedSkill(text, skill, [skill]) === text });
  }
  return results;
}
const before = evaluate(baseline), after = evaluate({ analyzeAts, appendConfirmedSkill });
const report = { revision, method:'Curated English regression cases with manually specified expectations. Not a representative accuracy study.',
  cases:after.map((row, i) => ({ id:row.id, baselinePassed:before[i].passed, currentPassed:row.passed })),
  baselinePassed:before.filter(r => r.passed).length, currentPassed:after.filter(r => r.passed).length, total:after.length };
const target = 'evidence/benchmarks/ats-context-regression.json';
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (await readFile(target, 'utf8') !== output) throw new Error('ATS regression report differs.');
} else await writeFile(target, output);
console.log('ATS context cases:', report.baselinePassed, '→', report.currentPassed, 'of', report.total);
if (report.currentPassed !== report.total) process.exitCode = 1;
