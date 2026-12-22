import { readFile, writeFile } from 'node:fs/promises';

const id = process.argv[2];
if (!id || !/^\d{8}T\d{9}Z$/.test(id)) throw new Error('Provide a valid private session ID.');
const base = new URL('../.evidence-private/' + id, import.meta.url);
const read = async suffix => (await readFile(new URL(base.href + suffix), 'utf8')).replace(/^\uFEFF/, '');
const metadata = JSON.parse(await read('.meta.json'));
const events = (await read('.jsonl')).split(/\r?\n/).filter(Boolean).flatMap(line => {
  try { return [JSON.parse(line)]; } catch { return []; }
});
const turns = events.filter(e => e.type === 'turn.completed');
const usage = turns.filter(e => e.usage).reduce((total, e) => {
  for (const [key, value] of Object.entries(e.usage)) {
    if (typeof value === 'number') total[key] = (total[key] || 0) + value;
  }
  return total;
}, {});
const items = events.filter(e => e.type === 'item.completed').map(e => e.item).filter(Boolean);
const messages = items.filter(item => item.type === 'agent_message').map(item => item.text).filter(Boolean);
const capabilities = [...new Set(items.map(item => item.type).filter(Boolean))];
const draft = {
  id, stage: metadata.stage, task: 'Review the recorded Codex run',
  reviewedForPublic: false, evidenceType: 'CLI event stream with manual review required',
  startedAt: metadata.startedAt, endedAt: metadata.endedAt,
  model: null, reasoningEffort: null,
  effortDecision: metadata.rationale || null, acceptance: metadata.acceptance || null,
  requestedModel: metadata.requestedModel || null, configuredEffort: metadata.configuredEffort || null,
  tokens: Object.keys(usage).length ? usage : null,
  prompt: metadata.prompt, responseSummary: messages.join('\n\n') || null,
  capabilities, exitCode: metadata.exitCode, artifacts: []
};
await writeFile(new URL(base.href + '.draft.json'), JSON.stringify(draft, null, 2) + '\n');
console.log('Private evidence draft created. Review and redact before copying to evidence/sessions/.');
