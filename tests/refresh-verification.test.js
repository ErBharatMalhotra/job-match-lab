import { describe, expect, it } from 'vitest';
import { verifyRefreshedIndex } from '../src/lib/refresh-verification.js';
import { mergeFeedSnapshots } from '../src/lib/freshness.js';
import { canonicalHash, findAppScript, findIndexAsset } from '../src/lib/live-index-verification.js';

const oldTime = '2026-12-20T12:00:00Z', now = '2026-12-21T12:00:00Z';
const previous = { generatedAt: oldTime, sourceStatus: [{ source: 'A', state: 'ok', checkedAt: oldTime }],
  jobs: [{ id: 'a', source: 'A', lastSeenAt: oldTime, feedState: 'seen', skills: [] }] };
const refreshed = () => mergeFeedSnapshots(previous, [], [{ source: 'A', state: 'failed', checkedAt: now }], now);

describe('refresh verification', () => {
  it('accepts an outage with preserved observations', () => {
    expect(verifyRefreshedIndex(previous, refreshed())).toMatchObject({ valid: true,
      counts: { retained: 1, successfulSources: 0, failedSources: 1 } });
  });
  it('rejects fabricated observations, duplicates and private descriptions', () => {
    const current = refreshed();
    current.jobs[0].lastSeenAt = now;
    current.jobs[0].description = 'private';
    current.jobs.push({ ...current.jobs[0] });
    const result = verifyRefreshedIndex(previous, current);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Retained posting observation changed');
    expect(result.errors).toContain('Missing or duplicate posting ID');
    expect(result.errors).toContain('Full posting description in public index');
  });
  it('checks successful observations and advancing timestamps', () => {
    const current = mergeFeedSnapshots(previous, [{ id: 'a', source: 'A', skills: [] }],
      [{ source: 'A', state: 'ok', checkedAt: now }], now);
    expect(verifyRefreshedIndex(previous, current).valid).toBe(true);
    current.sourceStatus[0].state = 'failed';
    expect(verifyRefreshedIndex(previous, current).errors).toContain('Seen posting lacks a successful source observation');
    expect(verifyRefreshedIndex(previous, previous).valid).toBe(false);
  });
});

describe('production asset verification', () => {
  it('finds the bundled index and normalizes line endings for hashing', () => {
    expect(findAppScript('<script type="module" src="/assets/index-ab_12.js"></script>')).toBe('/assets/index-ab_12.js');
    expect(findIndexAsset('const x="/assets/jobs-ab_12.json"')).toBe('/assets/jobs-ab_12.json');
    expect(findAppScript('<script src="https://example.com/other.js"></script>')).toBeNull();
    expect(canonicalHash('a\r\nb')).toBe(canonicalHash('a\nb'));
  });
});
