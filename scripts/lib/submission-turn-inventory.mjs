import { summarizeTurnUsage } from '../turn-usage-summary.mjs';

// The candidate export is private. Project-directory matches alone do not
// establish relevance, so inventory metadata without copying message text.
export function candidateTurnInventory(turns) {
  if (!Array.isArray(turns)) throw new Error('Invalid candidate transcript.');
  const completed = turns.filter(turn => turn && typeof turn.endedAt === 'string');
  const summary = summarizeTurnUsage(completed);
  const label = value => typeof value === 'string' && /^[a-zA-Z0-9._-]{1,80}$/.test(value) ? value : null;
  const date = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) ? value : null;
  const fields = ['input_tokens', 'cached_input_tokens', 'cache_write_input_tokens', 'output_tokens',
    'reasoning_output_tokens', 'total_tokens'];
  const rows = completed.map((turn, index) => {
    const usage = turn.usage;
    const valid = usage && fields.every(key => Number.isSafeInteger(usage[key]) && usage[key] >= 0) &&
      usage.total_tokens === usage.input_tokens + usage.output_tokens &&
      usage.cached_input_tokens <= usage.input_tokens && usage.reasoning_output_tokens <= usage.output_tokens;
    const calls = Object.values(turn.toolCalls || {}).filter(n => Number.isSafeInteger(n) && n >= 0);
    return { number: index + 1, startedAt: date(turn.startedAt), endedAt: date(turn.endedAt),
      model: label(turn.model), effort: label(turn.effort),
      usage: valid ? Object.fromEntries(fields.map(key => [key, usage[key]])) : null,
      toolCallCount: calls.reduce((sum, n) => sum + n, 0) };
  });
  return { summary, rows, excludedIncomplete: turns.length - completed.length };
}
