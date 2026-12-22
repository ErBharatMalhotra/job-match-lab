import { describe, expect, it } from 'vitest';
import { assertDisjoint, digest, idKey, pairKey, titleKey } from '../scripts/lib/validation-provenance.mjs';
import { coveredIds, greedyBaseline, validationGaps } from '../src/lib/validation-baselines.js';

const empty = () => ({ indexIds: [], indexUrls: [], indexPairs: [], priorIds: [], priorUrls: [], priorTitles: [] });
const posting = { id: 'jobicy:42', company: 'Example Co', title: 'Analyst', url: 'https://example.com/42' };

describe('validation provenance', () => {
  it('rejects indexed cross-provider reposts and prior-study matches', () => {
    for (const [key, value] of [
      ['indexIds', idKey(posting.id)], ['indexUrls', posting.url], ['indexPairs', pairKey(posting)],
      ['priorIds', idKey(posting.id)], ['priorUrls', posting.url], ['priorTitles', titleKey(posting.title)]
    ]) {
      const exclusions = empty();
      exclusions[key].push(digest(value));
      expect(() => assertDisjoint([posting], exclusions)).toThrow('Validation overlap');
    }
    expect(() => assertDisjoint([posting], empty())).not.toThrow();
    expect(() => assertDisjoint([posting, { ...posting, id: 'other:42' }], empty())).toThrow('Validation overlap');
    expect(() => assertDisjoint([posting], {})).toThrow('Missing exclusion manifest');
  });
  it('excludes stale, failed and unsupported rows from baseline training', () => {
    const now = Date.parse('2026-12-22T12:00:00Z');
    const row = { field: 'Technology', location: 'India', skills: ['SQL'],
      skillEvidence: { SQL: 'required' }, feedState: 'seen', lastSeenAt: '2026-12-22T11:00:00Z' };
    const rows = [{ ...row, id: 'recent' }, { ...row, id: 'stale', lastSeenAt: '2026-12-01T00:00:00Z' },
      { ...row, id: 'failed', feedState: 'source_unavailable' }, { ...row, id: 'other', location: 'US' }];
    expect(validationGaps(rows, { field: 'Technology', country: 'India', skills: [] }, 'required', now))
      .toEqual([{ id: 'recent', missing: ['SQL'] }]);
  });
  it('uses the same budget for frequency and cheapest baselines', () => {
    const rows = [['SQL'], ['SQL'], ['Git']];
    const costs = { SQL: 30, Git: 10 };
    expect(greedyBaseline(rows, costs, 30, 'frequency')).toEqual(['SQL']);
    expect(greedyBaseline(rows, costs, 30, 'cheapest')).toEqual(['Git']);
    expect(coveredIds([{ id: 'a', missing: ['SQL', 'Git'] }, { id: 'b', missing: ['Git'] }], ['Git'])).toEqual(['b']);
  });
});
