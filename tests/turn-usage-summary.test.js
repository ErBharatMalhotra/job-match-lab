import { describe, expect, it } from 'vitest';
import { summarizeTurnUsage } from '../scripts/turn-usage-summary.mjs';

const usage = { input_tokens: 100, cached_input_tokens: 60, cache_write_input_tokens: 0,
  output_tokens: 20, reasoning_output_tokens: 8, total_tokens: 120 };
const turn = (id, overrides = {}) => ({ id, startedAt: id, endedAt: 'end',
  model: 'example', effort: 'medium', usage, ...overrides });

describe('private transcript usage', () => {
  it('counts completed turns once and preserves subset counters separately', () => {
    const result = summarizeTurnUsage([turn('a'), turn('b'), turn('c', { endedAt: null })]);
    expect(result).toMatchObject({ turns: 3, counted: 2, unavailable: 1, invalid: 0,
      totals: { input_tokens: 200, cached_input_tokens: 120, output_tokens: 40,
        reasoning_output_tokens: 16, total_tokens: 240 },
      settings: [{ model: 'example', effort: 'medium', count: 3 }] });
  });
  it('excludes malformed counters and reports missing usage', () => {
    const result = summarizeTurnUsage([turn('a', { usage: { ...usage, total_tokens: 121 } }),
      turn('b', { usage: { ...usage, cached_input_tokens: 101 } }),
      turn('c', { usage: { ...usage, reasoning_output_tokens: 21 } }),
      turn('d', { usage: null })]);
    expect(result).toMatchObject({ counted: 0, invalid: 3, unavailable: 1, totals: { total_tokens: 0 } });
  });
  it('rejects duplicate identities and missing identities', () => {
    expect(() => summarizeTurnUsage([turn('a'), turn('a')])).toThrow();
    expect(() => summarizeTurnUsage([{}])).toThrow();
  });
  it('keeps unknown settings explicit', () => {
    expect(summarizeTurnUsage([turn('a', { model: null, effort: null })]).settings)
      .toEqual([{ model: null, effort: null, count: 1 }]);
  });
});
