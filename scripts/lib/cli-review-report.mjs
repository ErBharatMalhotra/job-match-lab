const fields = ['input_tokens', 'cached_input_tokens', 'cache_write_input_tokens',
  'output_tokens', 'reasoning_output_tokens'];

export function reviewReportPath(value) {
  if (typeof value !== 'string' || !/^evidence\/benchmarks\/[a-z0-9-]+\.json$/.test(value)) {
    throw new Error('Invalid CLI review report path.');
  }
  return value;
}

export function reviewReportRuns(report) {
  if (!Array.isArray(report?.runs) || !report.runs.length) throw new Error('Missing CLI review runs.');
  return report.runs.map(run => {
    if (typeof run.model !== 'string' || !run.model || !['low', 'medium', 'high', 'xhigh'].includes(run.effort) ||
        !Number.isFinite(Date.parse(run.startedAt)) || !Number.isFinite(Date.parse(run.endedAt)) ||
        Date.parse(run.endedAt) < Date.parse(run.startedAt) ||
        fields.some(field => !Number.isSafeInteger(run.usage?.[field]) || run.usage[field] < 0) ||
        run.usage.cached_input_tokens > run.usage.input_tokens ||
        run.usage.reasoning_output_tokens > run.usage.output_tokens) {
      throw new Error('Invalid CLI review metadata.');
    }
    return { model: run.model, effort: run.effort, startedAt: run.startedAt, endedAt: run.endedAt,
      usage: Object.fromEntries(fields.map(field => [field, run.usage[field]])) };
  });
}
