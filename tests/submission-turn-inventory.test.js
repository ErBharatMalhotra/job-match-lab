import { describe, expect, it } from 'vitest';
import { candidateTurnInventory } from '../scripts/lib/submission-turn-inventory.mjs';

const usage = { input_tokens: 20, cached_input_tokens: 8, cache_write_input_tokens: 0,
  output_tokens: 5, reasoning_output_tokens: 2, total_tokens: 25 };
const turn = { id: 'one', startedAt: '2026-12-25T01:00:00Z', endedAt: '2026-12-25T01:01:00Z',
  model: 'model-1', effort: 'medium', usage, toolCalls: { exec: 2 }, messages: [{ text: 'private' }] };

describe('submission candidate inventory', () => {
  it('retains observed metadata without copying messages or identifiers', () => {
    const result = candidateTurnInventory([turn, { ...turn, id: 'active', endedAt: null }]);
    expect(result.rows).toEqual([{ number: 1, startedAt: turn.startedAt, endedAt: turn.endedAt,
      model: 'model-1', effort: 'medium', usage, toolCallCount: 2 }]);
    expect(result.excludedIncomplete).toBe(1);
    expect(result.summary.counted).toBe(1);
    expect(JSON.stringify(result)).not.toContain('private');
  });
  it('omits invalid usage and unsafe labels, and rejects duplicate identities', () => {
    const result = candidateTurnInventory([{ ...turn, model: 'a@example.com', usage: { ...usage, total_tokens: 99 } }]);
    expect(result.rows[0].model).toBeNull();
    expect(result.rows[0].usage).toBeNull();
    expect(result.summary.invalid).toBe(1);
    expect(() => candidateTurnInventory([turn, turn])).toThrow(/duplicate/);
  });
});
