import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { practiceImpact, practiceRecommendations } from '../src/lib/practice-impact.js';
import { locationStatus, simulate } from '../src/lib/matching.js';
import { analyzeAts, appendConfirmedSkill } from '../src/lib/ats-check.js';

const bytes = await readFile('evidence/benchmarks/practice-validation-fixture.json');
const fixture = JSON.parse(bytes);
const original = JSON.stringify(fixture.jobs);
const tasks = [
  { id:'ticket-counts', skill:'SQL', checks:2, profiles:[
    ['generalist', ['Python', 'Git', 'Excel']],
    ['analyst', ['Excel', 'Statistics', 'Financial analysis', 'Financial reporting', 'Python']],
    ['data engineer', ['Python', 'Pandas', 'PostgreSQL', 'Docker', 'AWS', 'Git']]
  ] },
  { id:'unique-ids', skill:'JavaScript', checks:3, profiles:[
    ['frontend', ['TypeScript', 'React', 'Git']],
    ['web developer', ['TypeScript', 'React', 'Git', 'HTML', 'CSS', 'Node.js', 'REST']],
    ['backend', ['TypeScript', 'Node.js', 'SQL', 'PostgreSQL', 'Docker', 'AWS', 'Git', 'REST']]
  ] }
];
const countries = ['India', 'United States', 'United Kingdom', 'Canada', 'Germany', 'Australia'];
const weights = { required:3, preferred:2, mentioned:1, optional:0 };
const scenarios = [], unlockedIds = new Set(), eligibleIds = new Set(), atsIds = new Set();
assert.equal(new Set(fixture.jobs.map(job => job.id)).size, fixture.jobs.length);
assert.equal(new Set(fixture.jobs.map(job => job.url)).size, fixture.jobs.length);

for (const definition of tasks) for (const [profileName, baseSkills] of definition.profiles) {
  const task = { ...definition, base:baseSkills };
  const result = { results:Array.from({ length:task.checks }, () => ({ passed:true })) };
  const impact = practiceImpact(task.id, result, Date.parse(fixture.collectedAt));
  assert.equal(impact?.skill, task.skill);
  assert.equal(practiceImpact(task.id, { results:result.results.slice(1) }), null);
  assert.equal(practiceImpact(task.id, { results:result.results.map(() => ({ passed:false })) }), null);
  for (const country of countries) for (const basis of ['required', 'mentions']) {
    const skillsFor = job => [...new Set(job.skills || [])].filter(skill =>
      basis === 'mentions' || job.skillEvidence?.[skill] === 'required');
    // The oracle independently evaluates set coverage. Geography uses the same
    // text parser as the app and therefore does not validate geography accuracy.
    const eligible = fixture.jobs.filter(job => locationStatus(job.location, country) === 'supported' && skillsFor(job).length);
    const base = new Set(task.base), expanded = new Set([...task.base, task.skill]);
    const before = eligible.filter(job => skillsFor(job).every(skill => base.has(skill)));
    const after = eligible.filter(job => skillsFor(job).every(skill => expanded.has(skill)));
    const beforeIds = new Set(before.map(job => job.id));
    const unlocked = after.filter(job => !beforeIds.has(job.id));
    const actual = simulate(fixture.jobs, task.base, [impact.skill], country, basis);
    assert.deepEqual(actual.before.map(j => j.id), before.map(j => j.id));
    assert.deepEqual(actual.after.map(j => j.id), after.map(j => j.id));
    assert.deepEqual(actual.unlocked.map(j => j.id), unlocked.map(j => j.id));
    assert.equal(actual.eligibleCount, eligible.length);
    eligible.forEach(job => eligibleIds.add(job.id));
    unlocked.forEach(job => unlockedIds.add(job.id));
    let atsReviewed = 0, atsIncreased = 0, atsUnscored = 0;
    for (const job of unlocked) {
      // Fictional resume facts. A practice pass alone never confirms a skill.
      const resume = 'Skills\n' + task.base.join(', ');
      const baseline = analyzeAts({ resume, job });
      const edited = appendConfirmedSkill(resume, task.skill, [task.skill]);
      const updated = analyzeAts({ resume:edited, job, confirmed:[task.skill] });
      assert.equal(appendConfirmedSkill(resume, task.skill, []), resume);
      const weighted = present => {
        let total = 0, matched = 0;
        for (const skill of [...new Set(job.skills || [])]) {
          const kind = job.skillEvidence?.[skill] || 'mentioned';
          const weight = weights[kind] ?? 1;
          total += weight;
          if (present.has(skill)) matched += weight;
        }
        return total ? Math.round(100 * matched / total) : null;
      };
      assert.equal(baseline.score, weighted(base));
      assert.equal(updated.score, weighted(expanded));
      atsReviewed++; atsIds.add(job.id);
      if (baseline.score === null || updated.score === null) atsUnscored++;
      else if (updated.score > baseline.score) atsIncreased++;
    }
    const partialImprovement = eligible.filter(job => skillsFor(job).includes(task.skill) &&
      !base.has(task.skill) && !skillsFor(job).every(skill => expanded.has(skill))).length;
    scenarios.push({ skill:task.skill, profile:profileName, country, basis, eligible:eligible.length, before:before.length,
      after:after.length, newlyCovered:unlocked.length, partialImprovement, atsReviewed, atsIncreased, atsUnscored });
  }
}
assert.equal(JSON.stringify(fixture.jobs), original, 'Validation must not mutate postings');
assert.deepEqual(practiceRecommendations([{ topic:'Algorithms', correctAnswer:true }]), []);
const report = {
  collectedAt:fixture.collectedAt, fixtureSha256:createHash('sha256').update(bytes.toString().replace(/\r\n/g, '\n')).digest('hex'),
  indexSha256:fixture.indexSha256, collection:fixture.sources, postings:fixture.jobs.length,
  summary:{ scenarios:scenarios.length, scenariosWithNewCoverage:scenarios.filter(s => s.newlyCovered).length,
    scenariosWithoutEligibleData:scenarios.filter(s => !s.eligible).length,
    distinctEligiblePostings:eligibleIds.size, distinctNewlyCoveredPostings:unlockedIds.size,
    distinctAtsReviewed:atsIds.size }, scenarios,
  limitations:'Synthetic profiles and simulated practice passes. Counts overlap across countries and bases. Geography and skill cues use app heuristics. Set and weight checks validate implementation only. No human outcomes or competitor superiority measured.'
};
const output = JSON.stringify(report, null, 2) + '\n';
const path = 'evidence/benchmarks/practice-validation.json';
if (process.argv.includes('--check')) {
  if ((await readFile(path, 'utf8')).replace(/\r\n/g, '\n') !== output) throw new Error('Practice validation report is out of date');
} else await writeFile(path, output);
console.log(JSON.stringify(report.summary));
