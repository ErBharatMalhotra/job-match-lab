import { safeUrl, simulationSkills } from './matching.js';
import { decisionSettings } from './decision.js';

// Escape text before placing user-controlled or provider text in Markdown.
const text = value => String(value ?? '').replace(/\s+/g, ' ').trim()
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/[\\`*_{}\[\]()#+.!|~-]/g, '\\$&');
const link = value => safeUrl(value).replace(/[()<>\\]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase());

export function decisionBrief(result, profile, settings, now = Date.now()) {
  const options = decisionSettings(settings);
  const basis = result.basis === 'mentions' ? 'all mentions' : 'required cues';
  const known = new Set(profile.skills || []);
  const lines = ['# Job Match Lab decision brief', '',
    'Created ' + new Date(now).toISOString(), '',
    ...(profile.isSample ? ['**Sample profile. Replace these example skills before using this plan.**', ''] : []),
    '## Scope', '',
    '- Country: ' + text(profile.country),
    '- Field: ' + text(options.field === 'all' ? 'All fields' : options.field),
    '- Role filter: ' + text(options.query || 'All roles'),
    '- Coverage basis: ' + basis,
    '- Planning goal: ' + (result.sourceSensitivity?.goal === 'resilient' ? 'Source resilience' : 'Listing coverage'),
    '- Learning budget: ' + result.budget + ' hours',
    '- Confirmed skills: ' + text([...known].join(', ') || 'None'),
    ...(Object.keys(options.upperCosts).length ? [
      '- Stress-test upper estimates (hours, before nominal floor): ' +
        text(Object.entries(options.upperCosts).map(([skill, hours]) => skill + ' ' + hours).join(', '))
    ] : []),
    '', '## Hypothetical learning plan', '',
    'Estimated total: ' + result.hours + ' hours.', '',
    ...(result.optimality ? [result.optimality.coverageProven ? 'Maximum detected coverage is proven for the current scope and budget.' :
      'Detected coverage upper bound: ' + result.optimality.upperBound + ' listings.', ''] : []),
    ...result.selected.map(skill => '- ' + text(skill) + ' · ' + (options.costs[skill] ?? 20) + ' estimated hours'),
    ...(result.selected.length ? [] : ['No additional skills selected.']), ''];
  const section = (title, jobs, hypothetical) => {
    lines.push('## ' + title + ' (' + jobs.length + ')', '');
    if (!jobs.length) lines.push('No comparable listings in this section.', '');
    for (const job of jobs) {
      const cues = simulationSkills(job, result.basis);
      const missing = cues.filter(skill => !known.has(skill));
      const url = link(job.url);
      const seen = Date.parse(job.lastSeenAt || job.lastCheckedAt || '');
      lines.push('### ' + text(job.title) + ' · ' + text(job.company), '',
        '- Source: ' + text(job.source || 'Unknown'),
        '- Location evidence: ' + text(job.location || 'Unknown'),
        '- Observed: ' + (Number.isFinite(seen) ? new Date(seen).toISOString() : 'Unknown'),
        '- ' + (hypothetical ? 'Hypothetical additions' : 'Detected cues covered') + ': ' +
          text((hypothetical ? missing : cues).join(', ') || 'None'),
        ...(hypothetical ? ['- All compared cues: ' + text(cues.join(', '))] : []),
        ...(job.listingReview && Object.keys(job.listingReview.labels || {}).length ? ['- Includes local cue reviews.'] : []),
        ...(url ? ['- Original listing: <' + url + '>'] : ['- Original listing link unavailable.']), '');
    }
  };
  section('Apply now · detected cues covered', result.apply, false);
  section('Additional listings with hypothetical skills', result.newly, true);
  lines.push('## Limitations', '',
    'Skill cues and location evidence can be incomplete. Hypothetical skills are not confirmed experience. Learning hours are estimates. Review the original listing, work authorization and all qualifications before applying. Observation does not establish vacancy status or hiring probability.', '');
  return lines.join('\n');
}
