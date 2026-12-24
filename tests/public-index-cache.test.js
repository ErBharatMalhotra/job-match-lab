import { describe, expect, it } from 'vitest';
import { newerPublicIndex, validPublicIndex } from '../src/lib/public-index-cache.js';

const snapshot = generatedAt => ({ generatedAt, jobs:[], sourceStatus:[] });
describe('public index cache', () => {
  it('requires a dated index with both arrays', () => {
    expect(validPublicIndex(snapshot('2026-12-24T12:00:00Z'))).toBe(true);
    for (const value of [null, {}, { jobs:[], sourceStatus:[] }, snapshot('invalid'), { generatedAt:'2026-12-24', jobs:[] }])
      expect(validPublicIndex(value)).toBe(false);
  });
  it('prevents an older tab from replacing a newer cached snapshot', () => {
    const older = snapshot('2026-12-23T12:00:00Z'), newer = snapshot('2026-12-24T12:00:00Z');
    expect(newerPublicIndex(older, newer)).toBe(false);
    expect(newerPublicIndex(newer, older)).toBe(true);
    expect(newerPublicIndex(newer, newer)).toBe(true);
    expect(newerPublicIndex({}, older)).toBe(false);
  });
});
