// Render a private, reviewable PDF from the public evidence and optional transcript.
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { chromium } from '@playwright/test';
import { summarizeTurnUsage } from './turn-usage-summary.mjs';
import { redactPrivateTerms } from './lib/submission-redaction.mjs';
import { reviewReportPath, reviewReportRuns } from './lib/cli-review-report.mjs';
import { candidateTurnInventory } from './lib/submission-turn-inventory.mjs';

const includeTranscript = process.argv.includes('--include-private-transcript');
const expandedTranscript = process.argv.includes('--expanded-transcript');
const contextTranscript = process.argv.includes('--project-context-transcript');
const reviewedTranscript = process.argv.includes('--reviewed-project-transcript');
const inventory = process.argv.includes('--candidate-inventory');
if (inventory && !reviewedTranscript) throw new Error('Candidate inventory requires the reviewed appendix.');
const termsFlag = process.argv.indexOf('--private-terms');
const privateTerms = termsFlag >= 0 ? JSON.parse(await readFile(process.argv[termsFlag + 1], 'utf8')) : [];
if (!Array.isArray(privateTerms) || !privateTerms.every(t => typeof t === 'string'))
  throw new Error('Private terms must be a JSON array of strings.');
if ([includeTranscript, expandedTranscript, contextTranscript, reviewedTranscript].filter(Boolean).length > 1) {
  throw new Error('Choose one transcript appendix.');
}
const manifest = JSON.parse(await readFile('evidence/manifest.json', 'utf8'));
const records = manifest.sessions || [];
if (!records.length || records.some(s => !s.reviewedForPublic || s.prompt || s.rawTranscript)) {
  throw new Error('Review and regenerate the evidence manifest first.');
}
const escape = value => redactPrivateTerms(value, privateTerms).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const detail = (label, value) => '<p><b>' + escape(label) + '</b> ' + escape(value) + '</p>';
const format = value => value && typeof value === 'object' ? JSON.stringify(value) : value;
const stages = ['Understand', 'Plan', 'Build', 'Test', 'Review', 'Document', 'Ship', 'Automate'];
let html = '<h1>Job Match Lab</h1><h2>Codex Evidence Pack</h2>' +
  detail('Generated', manifest.generatedAt) +
  '<p>Reviewed milestone summaries. Usage may describe a single request or a shared turn. Unavailable values are marked.</p>';
const privateGuide = new URL('../.evidence-private/judging-review/judging-guide.mjs', import.meta.url);
if (existsSync(privateGuide)) {
  const { validateJudgingGuide } = await import(privateGuide.href);
  html += '<h2>Judging guide</h2><p>Use these links to jump to supporting milestone records. The weights come from the challenge rubric.</p>';
  for (const row of validateJudgingGuide(records)) {
    html += '<section class="guide-row"><h3>' + escape(row.criterion + ' · ' + row.weight + ' points') + '</h3>' +
      '<p>' + escape(row.note) + '</p><p>' + row.evidence.map(id =>
        '<a href="#' + id + '">' + escape(id) + '</a>').join(' · ') + '</p></section>';
  }
}
html += '<h2 class="new-page">Lifecycle coverage</h2><table><thead><tr><th>Stage</th><th>Reviewed records</th></tr></thead><tbody>';
for (const stage of stages) {
  const count = records.filter(s => s.stage.split(' / ').includes(stage)).length;
  html += '<tr><td>' + escape(stage) + '</td><td>' + count + '</td></tr>';
}
html += '</tbody></table><p>Records can cover several stages. Full IDs and details appear in the milestone section.</p>';
const cliReviews = records.filter(r => r.telemetrySource?.includes('CLI completed usage matched'));
const completed = records.filter(r => r.turnStartedAt && r.tokens && !cliReviews.includes(r));
const turnIds = new Set(completed.map(r => r.turnStartedAt));
if (turnIds.size !== completed.length) throw new Error('Duplicate completed turn usage. Reconcile evidence first.');
const usage = Object.fromEntries(['input_tokens', 'cached_input_tokens', 'output_tokens', 'reasoning_output_tokens']
  .map(key => [key, completed.reduce((sum, r) => sum + (Number.isSafeInteger(r.tokens[key]) ? r.tokens[key] : 0), 0)]));
html += '<h2>Model and effort</h2>' +
  detail('Completed desktop turns counted once', turnIds.size) +
  detail('Desktop usage for those turns', JSON.stringify(usage)) +
  detail('Separately reconciled CLI reviews', cliReviews.map(r => r.id + ' · ' + r.model + ' · ' + r.reasoningEffort).join(', ') || 'None') +
  '<p>CLI counters appear in their milestone records or attached review tables below.</p>' +
  '<p>Cached inputs are included in inputs. Reasoning tokens are included in outputs. Shared milestones reference the first usage record. Partial snapshots are separate.</p>' +
  '<p>CLI reviews are separate from the desktop totals. Recorded settings describe the observed turn context. Missing metadata remains unavailable.</p>';
html += '<h2 class="new-page">Milestone records</h2>';
for (const record of records) {
  html += '<section id="' + escape(record.id) + '"><h3>' + escape(record.id + ' | ' + record.stage) + '</h3>';
  if (record.turnStartedAt) html += detail('Turn start', record.turnStartedAt);
  if (record.acceptance) html += detail('Acceptance check', record.acceptance);
  for (const [label, key] of [
    ['Task','task'], ['Start','startedAt'], ['End','endedAt'], ['Model','model'],
    ['Reasoning effort','reasoningEffort'], ['Requested model','requestedModel'],
    ['Configured effort','configuredEffort'], ['Token usage','tokens'],
    ['Telemetry source','telemetrySource'], ['Telemetry scope','telemetryScope'],
    ['Effort decision','effortDecision'], ['Capability fit','capabilityFit'],
    ['Outcome','responseSummary'], ['Evidence type','evidenceType']
  ]) html += detail(label, format(record[key]));
  html += detail('Capabilities', (record.capabilities || []).join(', '));
  if (record.cliReviewReport) {
    const report = JSON.parse(await readFile(reviewReportPath(record.cliReviewReport), 'utf8'));
    html += detail('CLI review report', record.cliReviewReport);
    for (const run of reviewReportRuns(report)) {
      html += detail('Observed CLI review', run.model + ' · ' + run.effort) +
        detail('Completed turn interval', run.startedAt + ' – ' + run.endedAt) +
        detail('CLI token usage', format(run.usage));
    }
  }
  html += detail('Artifacts', (record.artifacts || []).join(', ')) + '</section>';
}
if (includeTranscript || expandedTranscript || contextTranscript || reviewedTranscript) {
  const transcriptPath = reviewedTranscript ? '.evidence-private/project-transcript-reviewed.json' :
    contextTranscript ? '.evidence-private/project-context-transcript-review.json' :
    '.evidence-private/project-transcript' + (expandedTranscript ? '-expanded' : '') + '.json';
  const transcript = JSON.parse(await readFile(transcriptPath, 'utf8'));
  if (reviewedTranscript && (transcript.reviewedForSubmission !== true ||
      !/^[a-f0-9]{64}$/.test(transcript.sourceSha256 || '') ||
      !Array.isArray(transcript.turns) || !transcript.turns.length ||
      transcript.turns.some(turn => !turn.endedAt))) {
    throw new Error('Apply the private transcript review before rendering.');
  }
  if (reviewedTranscript) {
    const hashFile = async path => createHash('sha256').update(await readFile(path)).digest('hex');
    if (await hashFile('.evidence-private/project-context-transcript-review.json') !== transcript.sourceSha256 ||
        await hashFile('.evidence-private/project-transcript-decisions.json') !== transcript.reviewSha256) {
      throw new Error('The source or review changed. Apply a fresh review before rendering.');
    }
  }
  html += '<article><h2>Available conversation appendix</h2><p>' + escape(transcript.warning) +
    '</p><p>This appendix contains available visible messages from matched project turns. Tool output, images and internal reasoning are excluded.</p>';
  if (reviewedTranscript) html += detail('Turns selected for this appendix', transcript.turns.length) +
    detail('Other candidate turns excluded', transcript.excludedTurns) +
    '<p>This is a reviewed selection from a private snapshot. Later work is represented by the milestone records above.</p>';
  if (transcript.unmatchedMilestones?.length) {
    html += detail('Milestones without a matching turn in the supplied log', transcript.unmatchedMilestones.join(', '));
  }
  if (contextTranscript || reviewedTranscript) {
    const summary = summarizeTurnUsage(transcript.turns);
    html += '<h3>Private transcript telemetry</h3>' +
      detail('Matched turns', summary.turns) +
      detail('Completed turns with valid usage', summary.counted) +
      detail('Unavailable usage', summary.unavailable) +
      detail('Invalid usage excluded', summary.invalid) +
      detail('Observed usage totals', format(summary.totals)) +
      detail('Observed context settings by turn', format(summary.settings)) +
      '<p>These totals cover the selected transcript turns. They overlap with milestone totals and must not be added to them. Cached inputs and reasoning outputs are subsets.</p>';
  }
  for (const turn of transcript.turns) {
    html += '<h3>' + escape(turn.milestones?.join(', ') || 'Project conversation') + '</h3>' + detail('Started', turn.startedAt);
    if (contextTranscript || reviewedTranscript) {
      html += detail('Completed', turn.endedAt) + detail('Observed model', turn.model) +
        detail('Observed effort', turn.effort) + detail('Usage', format(turn.usage)) +
        detail('Recorded tool calls', turn.toolCalls ? format(turn.toolCalls) : 'Unavailable');
    }
    for (const message of turn.messages) {
      html += '<h4>' + escape(message.role + ' | ' + (message.timestamp || 'Unavailable')) +
        '</h4><div class="message">' + escape(message.text) + '</div>';
    }
  }
  html += '</article>';
}
if (inventory) {
  const raw = await readFile('.evidence-private/project-context-transcript-fresh.json');
  const candidate = JSON.parse(raw);
  const { summary, rows, excludedIncomplete } = candidateTurnInventory(candidate.turns);
  html += '<article><h2>Candidate turn metadata inventory</h2><p>Directory matches only. Relevance and message privacy are not established for these candidates. Message text and tool output are omitted. This inventory overlaps the reviewed appendix and milestone records.</p>' +
    detail('Candidate source SHA-256', createHash('sha256').update(raw).digest('hex')) +
    detail('Completed candidates', rows.length) + detail('Incomplete candidates excluded', excludedIncomplete) +
    detail('Valid usage records', summary.counted) + detail('Unavailable usage', summary.unavailable) +
    detail('Invalid usage excluded', summary.invalid) +
    '<table><thead><tr><th>Turn / UTC interval</th><th>Model / effort</th><th>Tokens in / out / reasoning</th><th>Tool calls</th></tr></thead><tbody>';
  for (const row of rows) {
    html += '<tr><td>' + escape(row.number + ' · ' + (row.startedAt || 'Unknown') + ' – ' + (row.endedAt || 'Unknown')) +
      '</td><td>' + escape((row.model || 'Unknown') + ' / ' + (row.effort || 'Unknown')) + '</td><td>' +
      escape(row.usage ? [row.usage.input_tokens, row.usage.output_tokens, row.usage.reasoning_output_tokens].join(' / ') : 'Unavailable') +
      '</td><td>' + escape(row.toolCallCount) + '</td></tr>';
  }
  html += '</tbody></table><p>Reasoning output is included in output tokens. Token values describe matched completed turns only.</p></article>';
}
const document = '<!doctype html><html><head><meta charset="utf-8"><style>' +
  '@page{size:A4;margin:18mm 16mm 19mm}body{font:10pt/1.45 "Segoe UI","Nirmala UI",Arial,sans-serif;color:#172338}' +
  'h1{font-size:28pt;color:#17385a;margin:0}h2{font-size:17pt;color:#245781;margin:16pt 0 7pt}' +
  'h3{font-size:12pt;color:#265a78;border-bottom:1px solid #b9cddd;padding-bottom:4pt;margin:12pt 0 5pt}' +
  'h4{font-size:9pt;color:#365e78;margin:8pt 0 2pt}h2,h3,h4{break-after:avoid}' +
  'p{margin:3pt 0;overflow-wrap:anywhere}b{color:#294763}section{margin-bottom:9pt}.guide-row{break-inside:avoid}.guide-row h3{margin-top:7pt}a{color:#245781}' +
  'table{border-collapse:collapse;width:100%;margin:8pt 0}th,td{padding:4pt 7pt;text-align:left;border-bottom:1px solid #d4e0ea}th{background:#eaf1f7;color:#245781}.new-page{break-before:page}' +
  'article{break-before:page}.message{white-space:pre-wrap;overflow-wrap:anywhere;orphans:3;widows:3}' +
  '</style></head><body>' + html + '</body></html>';
const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
try {
  const page = await browser.newPage();
  await page.setContent(document);
  await page.evaluate(() => window.document.fonts.ready);
  await mkdir('.evidence-private', { recursive: true });
  const path = '.evidence-private/Codex-Evidence-Pack-' + (inventory ? 'reviewed-with-inventory' : reviewedTranscript ? 'reviewed-project' : contextTranscript ? 'project-context' : expandedTranscript ? 'expanded-conversation' : includeTranscript ? 'with-conversation' : 'summary') + '-review.pdf';
  await page.pdf({ path, format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font:9px Arial;color:#526079;width:100%;padding:0 16mm;display:flex;justify-content:space-between"><span>Job Match Lab | Codex Evidence Pack</span><span class="pageNumber"></span></div>' });
  console.log(path);
} finally { await browser.close(); }
