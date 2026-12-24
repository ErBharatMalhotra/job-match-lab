// Summarize completed desktop turns in a private transcript without estimating usage.
export function summarizeTurnUsage(turns) {
  const fields = ['input_tokens', 'cached_input_tokens', 'cache_write_input_tokens',
    'output_tokens', 'reasoning_output_tokens', 'total_tokens'];
  const totals = Object.fromEntries(fields.map(field => [field, 0]));
  const seen = new Set();
  const settings = new Map();
  let counted = 0, unavailable = 0, invalid = 0;
  for (const turn of turns) {
    const identity = turn.id || turn.startedAt;
    if (!identity || seen.has(identity)) throw new Error('Missing or duplicate transcript turn identity.');
    seen.add(identity);
    const setting = JSON.stringify([turn.model ?? null, turn.effort ?? null]);
    settings.set(setting, (settings.get(setting) || 0) + 1);
    const usage = turn.usage;
    if (!turn.endedAt || !usage) { unavailable++; continue; }
    if (fields.some(field => !Number.isSafeInteger(usage[field]) || usage[field] < 0) ||
        usage.total_tokens !== usage.input_tokens + usage.output_tokens ||
        usage.cached_input_tokens > usage.input_tokens ||
        usage.reasoning_output_tokens > usage.output_tokens) {
      invalid++;
      continue;
    }
    for (const field of fields) {
      if (!Number.isSafeInteger(totals[field] + usage[field])) throw new Error('Token total exceeds safe integer range.');
      totals[field] += usage[field];
    }
    counted++;
  }
  return { turns: turns.length, counted, unavailable, invalid, totals,
    settings: [...settings].map(([key, count]) => ({ model: JSON.parse(key)[0], effort: JSON.parse(key)[1], count })) };
}
