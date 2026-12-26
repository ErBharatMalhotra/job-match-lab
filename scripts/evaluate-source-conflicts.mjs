import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { groupListings } from '../src/lib/listings.js';
import { sourceConflicts } from '../src/lib/source-conflicts.js';

const bytes = await readFile('src/data/jobs.json');
const index = JSON.parse(bytes);
const now = Date.parse(index.generatedAt);
if (!Number.isFinite(now)) throw new Error('Index timestamp unavailable.');
const groups = groupListings(index.jobs, now);
let grouped = 0, disagreements = 0, skills = 0, incomplete = 0;
for (const group of groups) {
  if (!group.alternates?.length) continue;
  grouped++;
  const observations = [group, ...group.alternates];
  incomplete += observations.filter(o => o.sourceMetadataIncomplete).length;
  // Independent pairwise reference for explicit labels.
  const expected = new Set();
  for (let i = 0; i < observations.length; i++) for (let j = i + 1; j < observations.length; j++) {
    const a = observations[i], b = observations[j];
    if (a.sourceMetadataIncomplete || b.sourceMetadataIncomplete) continue;
    for (const [skill, label] of Object.entries(a.skillEvidence || {})) {
      const other = b.skillEvidence?.[skill];
      if (['required','preferred','optional'].includes(label) && ['required','preferred','optional'].includes(other) && label !== other) expected.add(skill);
    }
  }
  const actual = sourceConflicts(group).conflicts.map(c => c.skill);
  if (actual.length !== expected.size || actual.some(skill => !expected.has(skill))) throw new Error('Reference disagreement for ' + group.id);
  if (actual.length) disagreements++;
  skills += actual.length;
}
const report = { indexSha256:createHash('sha256').update(bytes).digest('hex'), indexTimestamp:index.generatedAt,
  indexed: index.jobs.length, groups:groups.length, crossSourceGroups:grouped, groupsWithDisagreements:disagreements,
  distinctSkillDisagreementsAcrossGroups:skills, incompleteObservations:incomplete,
  reference:'Pairwise explicit-label comparison on the same extracted cues',
  limitations:'Groups are possible matches. Extracted cues can be wrong. This does not establish identical requisitions or human usefulness.' };
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(report, null, 2) + '\n', { flag:'wx' });
console.log(JSON.stringify(report, null, 2));
