import { JOB_FIELDS, jobField } from './fields.js';
import { postingFreshness } from './freshness.js';
import { locationStatus, simulationSkills, safeUrl } from './matching.js';

export function coverageAudit(jobs, countries, now) {
  const fields = Object.fromEntries(JOB_FIELDS.map(field => [field, { recent:0, countries:{} }]));
  for (const country of countries) for (const row of Object.values(fields))
    row.countries[country] = { supported:0, unknown:0, restricted:0, withMentions:0, withRequired:0, linked:0 };
  const seen = new Set();
  for (const job of jobs) {
    if (!job.id || seen.has(job.id) || postingFreshness(job, now) !== 'recent') continue;
    seen.add(job.id);
    const row = fields[jobField(job)];
    row.recent++;
    for (const country of countries) {
      const counts = row.countries[country], status = locationStatus(job.location, country);
      counts[status]++;
      if (status !== 'supported') continue;
      if (simulationSkills(job).length) counts.withMentions++;
      if (simulationSkills(job, 'required').length) counts.withRequired++;
      if (safeUrl(job.url)) counts.linked++;
    }
  }
  return fields;
}
