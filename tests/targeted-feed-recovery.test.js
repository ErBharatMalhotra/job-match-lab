import { describe, expect, it } from 'vitest';
import { fullSyncTime, mergeTargetedRecovery } from '../src/lib/targeted-feed-recovery.js';
import { refreshPolicy, HOUR } from '../src/lib/refresh-policy.js';

const old = '2026-12-20T00:00:00Z', now = '2026-12-21T00:00:00Z';
const snapshot = { generatedAt:old, lastFeedAttemptAt:old, sourceStatus:[
  { source:'A', state:'failed', checkedAt:old, lastSuccessAt:old },
  { source:'B', state:'ok', checkedAt:old, lastSuccessAt:old }
], jobs:[
  { id:'a', source:'A', sourceKey:'a', skills:[], lastSeenAt:old, feedState:'source_unavailable' },
  { id:'b', source:'B', sourceKey:'b', skills:[], lastSeenAt:old, feedState:'seen' }
] };
describe('targeted feed recovery', () => {
  it('updates only selected sources and preserves the full refresh clock', () => {
    const next = mergeTargetedRecovery(snapshot, [{ id:'a', source:'A', sourceKey:'a', skills:[] }],
      [{ source:'A', state:'ok', checkedAt:now }], now);
    expect(next.jobs.find(j => j.id === 'b')).toEqual(snapshot.jobs[1]);
    expect(next.sourceStatus.find(s => s.source === 'B')).toEqual(snapshot.sourceStatus[1]);
    expect(next.jobs.find(j => j.id === 'a')).toMatchObject({ lastSeenAt:now, feedState:'seen' });
    expect(fullSyncTime(next)).toBe(old);
    expect(fullSyncTime(mergeTargetedRecovery({ ...snapshot, lastFeedAttemptAt:undefined }, [],
      [{ source:'A', state:'failed', checkedAt:now }], now))).toBe(old);
    expect(refreshPolicy({ mode:'recovery', snapshot:next, now:Date.parse(old) + 23 * HOUR }).allow).toBe(true);
  });
  it('keeps failed observations unavailable and rejects unrelated incoming jobs', () => {
    const next = mergeTargetedRecovery(snapshot, [], [{ source:'A', state:'failed', checkedAt:now }], now);
    expect(next.jobs.find(j => j.id === 'a')).toMatchObject({ lastSeenAt:old, feedState:'source_unavailable' });
    expect(() => mergeTargetedRecovery(snapshot, [{ id:'x', source:'B' }],
      [{ source:'A', state:'ok', checkedAt:now }], now)).toThrow('Unexpected recovery source');
  });
});
