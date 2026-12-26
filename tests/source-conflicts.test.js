import { describe, expect, it } from 'vitest';
import { sourceConflicts } from '../src/lib/source-conflicts.js';

describe('source requirement disagreements', () => {
  const a = { source:'A', url:'https://example.com/a', skillEvidence:{ Python:'required', SQL:'mentioned', React:'preferred' } };
  const b = { source:'B', url:'https://example.com/b', skillEvidence:{ Python:'preferred', SQL:'required', React:'preferred' } };

  it('reports explicit disagreements and source-specific missing requirements', () => {
    const result = sourceConflicts({ ...a, alternates:[b] }, ['SQL']);
    expect(result.conflicts).toEqual([{ skill:'Python', confirmed:false, signals:[
      { source:'A', url:a.url, label:'required', locallyReviewed:false },
      { source:'B', url:b.url, label:'preferred', locallyReviewed:false }
    ] }]);
    expect(result.sources).toEqual([
      { source:'A', requiredCount:1, missingRequired:['Python'] },
      { source:'B', requiredCount:1, missingRequired:[] }
    ]);
  });

  it('does not treat missing, mentioned or incomplete evidence as disagreement', () => {
    const result = sourceConflicts({ ...a, alternates:[
      { source:'B', skillEvidence:{ Python:'mentioned' } },
      { source:'C', sourceMetadataIncomplete:true, skillEvidence:{ Python:'preferred' } }
    ] });
    expect(result.conflicts).toEqual([]);
    expect(result.sources[2].requiredCount).toBe(0);
  });

  it('labels locally reviewed signals and handles an absent group', () => {
    const result = sourceConflicts({ ...a, alternates:[{ ...b, listingReview:{ labels:{ Python:'preferred' } } }] }, ['Python']);
    expect(result.conflicts[0]).toMatchObject({ confirmed:true, signals:[{}, { locallyReviewed:true }] });
    expect(sourceConflicts(null)).toEqual({ sources:[], conflicts:[] });
  });
  it('does not report disagreement within one ambiguous provider', () => {
    const result = sourceConflicts({ ...a, alternates:[{ ...b, source:'A' }] });
    expect(result.conflicts).toEqual([]);
  });
});
