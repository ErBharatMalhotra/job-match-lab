import { describe, expect, it } from 'vitest';
import { reviewReportPath, reviewReportRuns } from '../scripts/lib/cli-review-report.mjs';

const run = { model: 'test-model', effort: 'low', startedAt: '2026-12-24T10:00:00Z',
  endedAt: '2026-12-24T10:01:00Z', usage: { input_tokens: 100, cached_input_tokens: 60,
    cache_write_input_tokens: 0, output_tokens: 20, reasoning_output_tokens: 5 } };
describe('submission CLI review reports', () => {
  it('accepts only public benchmark paths and exposes only selected metadata', () => {
    expect(reviewReportPath('evidence/benchmarks/auth-effort-review.json')).toBe('evidence/benchmarks/auth-effort-review.json');
    for (const path of ['../private.json', 'evidence/benchmarks/../private.json', 'C:/private.json']) {
      expect(() => reviewReportPath(path)).toThrow();
    }
    expect(reviewReportRuns({ runs: [{ ...run, privateLog: 'omit' }] })).toEqual([run]);
  });
  it('rejects incomplete, reversed and inconsistent usage', () => {
    for (const patch of [{ endedAt: null }, { endedAt: '2026-12-24T09:00:00Z' },
      { effort: 'unknown' }, { usage: { ...run.usage, cached_input_tokens: 101 } },
      { usage: { ...run.usage, reasoning_output_tokens: 21 } }]) {
      expect(() => reviewReportRuns({ runs: [{ ...run, ...patch }] })).toThrow();
    }
  });
});
