import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { judgingGuide, validateJudgingGuide } from '../scripts/lib/judging-guide.mjs';

describe('submission judging guide', () => {
  it('covers the full rubric and references existing reviewed milestones', () => {
    const { sessions } = JSON.parse(readFileSync('evidence/manifest.json', 'utf8'));
    expect(judgingGuide.reduce((sum, row) => sum + row.weight, 0)).toBe(100);
    expect(validateJudgingGuide(sessions)).toHaveLength(5);
    expect(judgingGuide.every(row => row.evidence.every(id => sessions.find(s => s.id === id)?.reviewedForPublic))).toBe(true);
  });
  it('fails closed when a reference is missing', () => {
    expect(() => validateJudgingGuide([])).toThrow(/Missing judging guide milestone/);
  });
});
