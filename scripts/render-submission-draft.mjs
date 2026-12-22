// Render a private, reviewable PDF from the public evidence and optional transcript.
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';

const includeTranscript = process.argv.includes('--include-private-transcript');
const expandedTranscript = process.argv.includes('--expanded-transcript');
const manifest = JSON.parse(await readFile('evidence/manifest.json', 'utf8'));
const records = manifest.sessions || [];
if (!records.length || records.some(s => !s.reviewedForPublic || s.prompt || s.rawTranscript)) {
  throw new Error('Review and regenerate the evidence manifest first.');
}
const escape = value => String(value ?? 'Unavailable').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const detail = (label, value) => '<p><b>' + escape(label) + '</b> ' + escape(value) + '</p>';
const format = value => value && typeof value === 'object' ? JSON.stringify(value) : value;
const stages = ['Understand', 'Plan', 'Build', 'Test', 'Review', 'Document', 'Ship', 'Automate'];
let html = '<h1>Job Match Lab</h1><h2>Codex Evidence Pack</h2>' +
  detail('Generated', manifest.generatedAt) +
  '<p>Reviewed milestone summaries. Usage may describe a single request or a shared turn. Unavailable values are marked.</p>' +
  '<h2>Lifecycle coverage</h2>';
for (const stage of stages) {
  html += detail(stage, records.filter(s => s.stage.split(' / ').includes(stage)).map(s => s.id.split('-')[0]).join(', ') || 'No record');
}
const completed = records.filter(r => r.turnStartedAt && r.tokens);
html += '<h2>Model and effort</h2>' +
  detail('Completed turns counted once', completed.length) +
  '<p>Cached inputs are included in inputs. Reasoning tokens are included in outputs. Shared milestones reference the first usage record. Partial snapshots are separate.</p>' +
  '<p>The planner review used the inherited desktop setting for interpretation. An exhaustive calculation independently checked the recommended hours and coverage on small scenarios.</p>';
html += '<h2>Milestone records</h2>';
for (const record of records) {
  html += '<section><h3>' + escape(record.id + ' | ' + record.stage) + '</h3>';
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
  html += detail('Artifacts', (record.artifacts || []).join(', ')) + '</section>';
}
if (includeTranscript || expandedTranscript) {
  const transcript = JSON.parse(await readFile('.evidence-private/project-transcript' + (expandedTranscript ? '-expanded' : '') + '.json', 'utf8'));
  html += '<article><h2>Available conversation appendix</h2><p>' + escape(transcript.warning) +
    '</p><p>This appendix contains available visible messages from matched project turns. Tool output, images and internal reasoning are excluded.</p>';
  if (transcript.unmatchedMilestones?.length) {
    html += detail('Milestones without a matching turn in the supplied log', transcript.unmatchedMilestones.join(', '));
  }
  for (const turn of transcript.turns) {
    html += '<h3>' + escape(turn.milestones.join(', ')) + '</h3>' + detail('Started', turn.startedAt);
    for (const message of turn.messages) {
      html += '<h4>' + escape(message.role + ' | ' + (message.timestamp || 'Unavailable')) +
        '</h4><div class="message">' + escape(message.text) + '</div>';
    }
  }
  html += '</article>';
}
const document = '<!doctype html><html><head><meta charset="utf-8"><style>' +
  '@page{size:A4;margin:18mm 16mm 19mm}body{font:10pt/1.45 "Segoe UI","Nirmala UI",Arial,sans-serif;color:#172338}' +
  'h1{font-size:28pt;color:#17385a;margin:0}h2{font-size:17pt;color:#245781;margin:16pt 0 7pt}' +
  'h3{font-size:12pt;color:#265a78;border-bottom:1px solid #b9cddd;padding-bottom:4pt;margin:12pt 0 5pt}' +
  'h4{font-size:9pt;color:#365e78;margin:8pt 0 2pt}h2,h3,h4{break-after:avoid}' +
  'p{margin:3pt 0;overflow-wrap:anywhere}b{color:#294763}section{margin-bottom:9pt}' +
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
  const path = '.evidence-private/Codex-Evidence-Pack-' + (expandedTranscript ? 'expanded-conversation' : includeTranscript ? 'with-conversation' : 'summary') + '-review.pdf';
  await page.pdf({ path, format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font:9px Arial;color:#526079;width:100%;padding:0 16mm;display:flex;justify-content:space-between"><span>Job Match Lab | Codex Evidence Pack</span><span class="pageNumber"></span></div>' });
  console.log(path);
} finally { await browser.close(); }
