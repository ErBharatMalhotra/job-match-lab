import { readdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { reviewReportPath, reviewReportRuns } from './lib/cli-review-report.mjs';

const folder = new URL('../evidence/sessions/', import.meta.url);
const files = (await readdir(folder)).filter(name => name.endsWith('.json')).sort();
const sessions = [];
const ids = new Set();
const lifecycle = ['Understand', 'Plan', 'Build', 'Test', 'Review', 'Document', 'Ship', 'Automate'];
for (const file of files) {
  const record = JSON.parse(await readFile(new URL(file, folder), 'utf8'));
  if (!record.id || !record.stage || !record.task) throw new Error('Invalid evidence record: ' + file);
  if (ids.has(record.id)) throw new Error('Duplicate evidence ID: ' + record.id);
  ids.add(record.id);
  if (record.stage.split(' / ').some(stage => !lifecycle.includes(stage))) throw new Error('Unknown lifecycle stage: ' + file);
  if (record.reviewedForPublic !== true) throw new Error('Review for public release first: ' + file);
  if (record.prompt || record.rawTranscript) throw new Error('Remove raw chat content before publishing: ' + file);
  if (record.cliReviewReport) {
    const path = reviewReportPath(record.cliReviewReport);
    reviewReportRuns(JSON.parse(await readFile(new URL('../' + path, import.meta.url), 'utf8')));
  }
  sessions.push({ ...record, file: 'sessions/' + file });
}
const manifest = { project: 'Job Match Lab', schemaVersion: 1, generatedAt: new Date().toISOString(), sessions };
const lines = ['# Job Match Lab — Codex Evidence Pack', '', 'Generated from reviewed session records. Missing telemetry is marked unavailable.', ''];
lines.push('## Lifecycle coverage', '');
for (const stage of lifecycle) {
  const ids = sessions.filter(s => s.stage.split(' / ').includes(stage)).map(s => s.id);
  lines.push('- **' + stage + '** ' + (ids.join(', ') || 'No record'));
}
lines.push('');
for (const s of sessions) {
  lines.push('## ' + s.id + ' · ' + s.stage, '', '**Task** ' + s.task, '',
    '**Recorded start** ' + (s.startedAt || 'Unavailable'),
    '**Recorded end** ' + (s.endedAt || 'Unavailable'),
    '**Model** ' + (s.model || 'Unavailable'),
    '**Reasoning effort** ' + (s.reasoningEffort || 'Unavailable'),
    '**Requested model** ' + (s.requestedModel || 'Unspecified'),
    '**Configured effort** ' + (s.configuredEffort || 'Unspecified'),
    '**Effort decision** ' + (s.effortDecision || 'Not recorded'),
    ...(s.acceptance ? ['**Acceptance check** ' + s.acceptance] : []),
    ...(s.turnStartedAt ? ['**Turn start** ' + s.turnStartedAt] : []),
    '**Capability fit** ' + (s.capabilityFit || 'Not recorded'),
    '**Token usage** ' + (s.tokens ? JSON.stringify(s.tokens) : 'Unavailable'),
    '**Telemetry source** ' + (s.telemetrySource || 'Unavailable'),
    ...(s.cliReviewReport ? ['**CLI review report** [' + s.cliReviewReport + '](' + s.cliReviewReport.replace(/^evidence\//, '') + ')'] : []),
    '**Telemetry scope** ' + (s.telemetryScope || 'Unspecified'),
    '**Capabilities** ' + (s.capabilities || []).join(', '),
    '**Chat text** Omitted from public evidence.',
    '**Response / outcome** ' + (s.responseSummary || 'Unavailable'),
    '**Evidence type** ' + (s.evidenceType || 'Unspecified'),
    '**Artifacts** ' + ((s.artifacts || []).join(', ') || 'No public artifact listed'), '');
}
if (!sessions.length) lines.push('No reviewed sessions recorded yet.');
try {
  const commits = execFileSync('git', ['log', '-12', '--format=%h %s'], { encoding: 'utf8' }).trim();
  if (commits) lines.push('## Recent commits', '', '~~~text', commits, '~~~', '');
} catch {
  lines.push('Git history unavailable during generation.', '');
}
await writeFile(new URL('../evidence/manifest.json', import.meta.url), JSON.stringify(manifest, null, 2) + '\n');
await writeFile(new URL('../evidence/EVIDENCE_PACK.md', import.meta.url), lines.join('\n'));
console.log('Generated evidence pack from', sessions.length, 'reviewed records.');
