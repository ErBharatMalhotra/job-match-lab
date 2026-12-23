import { describe, expect, it } from 'vitest';
import { enabledBoards } from '../src/lib/board-registry.js';

const board = { provider: 'greenhouse', slug: 'example', company: 'Example', enabled: false };
describe('company board review', () => {
  it('keeps unreviewed boards disabled', () => {
    expect(enabledBoards({ boards: [board] })).toEqual([]);
    expect(() => enabledBoards({ boards: [{ ...board, enabled: true }] })).toThrow('reuse review');
  });
  it('requires a documented scope and rejects duplicate boards', () => {
    const approved = { ...board, enabled: true, reuseReview: { evidenceUrl: 'https://example.com/terms', checkedOn: '2026-12-22', scope: 'Public noncommercial display with attribution' } };
    expect(enabledBoards({ boards: [approved] })).toEqual([approved]);
    expect(() => enabledBoards({ boards: [board, board] })).toThrow('Duplicate');
  });
});
