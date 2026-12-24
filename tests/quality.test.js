import { describe, expect, it } from 'vitest';
import { classifyField } from '../src/lib/fields.js';
import { groupListings, listingForApplication, listingForSource, listingKey, uniquePostingIds } from '../src/lib/listings.js';
import { allowedLink, linkResult, publicAddress } from '../src/lib/link-health.js';
import { classifySkillEvidence, locationStatus } from '../src/lib/matching.js';
import { mergeFeedSnapshots } from '../src/lib/freshness.js';
import snapshot from '../src/data/jobs.json' with { type: 'json' };

const job = (id, source, extra = {}) => ({ id, source, title: 'Senior Engineer',
  company: 'Acme', location: 'India', url: 'https://example.com/' + id,
  skills: [], feedState: 'seen', ...extra });

describe('quality controls', () => {
  it.each([
    ['Senior Mechanical Design Engineer', 'Engineering & Manufacturing'],
    ['MLOps Engineer', 'Technology'], ['Senior Fullstack Engineer', 'Technology'],
    ['Associate Director, Art Direction', 'Design & Creative'],
    ['Full-Time Video Editor (Remote, Overseas)', 'Design & Creative'],
    ['Practicante Universitario Finanzas Virtual', 'Finance & Accounting'],
    ['ERP System Administrator', 'Technology'], ['Astronomy/Astrophysics Expert', 'Science & Research'],
    ['Advanced Support Lead', 'Customer Support']
  ])('classifies %s', (title, field) => expect(classifyField(title)).toBe(field));

  it('keeps the indexed video-editor listing in its source-designated field', () => {
    const listing = snapshot.jobs.find(job => job.source === 'We Work Remotely' &&
      job.title === 'Full-Time Video Editor (Remote, Overseas)');
    expect(listing).toMatchObject({ field: 'Design & Creative', category: 'Design' });
  });

  it('groups cross-source matches while retaining alternate links and preferring seen records', () => {
    const rows = groupListings([job('a', 'A', { feedState: 'not_in_latest_feed', lastSeenAt: '2026-12-19T12:00:00Z' }), job('b', 'B')]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 'b', alternates: [{ id: 'a', source: 'A', url: 'https://example.com/a',
      feedState: 'not_in_latest_feed', lastSeenAt: '2026-12-19T12:00:00Z' }] });
  });
  it('keeps the canonical application identity while selecting an alternate provider URL', () => {
    const grouped = groupListings([
      job('primary', 'A', { feedState: 'seen', lastSeenAt: '2026-12-20T11:00:00Z' }),
      job('alternate', 'B', { feedState: 'source_unavailable', lastSeenAt: '2026-12-19T11:00:00Z' })
    ], Date.parse('2026-12-20T12:00:00Z'))[0];
    const selected = listingForSource(grouped, 'B');
    expect(selected).toMatchObject({ id: 'primary', source: 'B', url: 'https://example.com/alternate',
      feedState: 'source_unavailable', lastSeenAt: '2026-12-19T11:00:00Z',
      alternates: [{ id: 'primary', source: 'A', url: 'https://example.com/primary' }] });
  });
  it('merges current and saved provider observations when an application target changes', () => {
    const target = listingForApplication(
      job('alternate', 'B', { url: 'https://example.com/new-alternate' }),
      { id: 'primary', selectedSourceId: 'alternate', source: 'B', url: 'https://example.com/old-alternate',
        alternates: [{ id: 'primary', source: 'A', url: 'https://example.com/primary' }] },
      'primary'
    );
    expect(target).toMatchObject({ id: 'primary', selectedSourceId: 'alternate', source: 'B',
      url: 'https://example.com/new-alternate',
      alternates: [{ id: 'primary', source: 'A', url: 'https://example.com/primary' }] });
  });
  it('keeps same-source requisitions and unknown locations separate', () => {
    expect(groupListings([job('a', 'A'), job('b', 'A'), job('c', 'B')])).toHaveLength(3);
    expect(listingKey(job('a', 'A', { location: 'Unspecified' }))).toBeNull();
    expect(groupListings([job('a', 'A', { location: 'Remote' }), job('b', 'B', { location: 'Remote' })])).toHaveLength(2);
  });
  it('preserves punctuation that distinguishes skills and different locations', () => {
    expect(groupListings([job('a', 'A', { title: 'C++ Engineer' }), job('b', 'B', { title: 'C# Engineer' })])).toHaveLength(2);
    expect(groupListings([job('a', 'A'), job('b', 'B', { location: 'Canada' })])).toHaveLength(2);
  });
  it('groups remote title and country spelling variants across sources', () => {
    expect(groupListings([
      job('a', 'A', { title: 'Engineer (Remote)', location: 'Remote - US' }),
      job('b', 'B', { title: 'Engineer', location: 'United States' })
    ])).toHaveLength(1);
  });
  it('prefers a recent observation over a richer stale listing', () => {
    const now = Date.parse('2026-12-20T12:00:00Z');
    const rows = groupListings([
      job('a', 'A', { lastSeenAt: '2026-12-10T12:00:00Z', descriptionHash: 'abc' }),
      job('b', 'B', { lastSeenAt: '2026-12-20T11:00:00Z' })
    ], now);
    expect(rows[0].id).toBe('b');
  });
  it('retains source observations through refresh and removes repeated IDs', () => {
    const a = job('a', 'A'), b = job('b', 'B');
    expect(uniquePostingIds([a, a, b])).toHaveLength(2);
    const now = '2026-12-20T12:00:00Z';
    const statuses = ['A', 'B'].map(source => ({ source, state: 'ok', checkedAt: now }));
    expect(mergeFeedSnapshots({}, [a, a, b], statuses, now).jobs).toHaveLength(2);
  });
  it.each([
    ['Worldwide except India', 'India', 'restricted'],
    ['India, not available in India', 'India', 'restricted'],
    ['Worldwide excluding US', 'India', 'unknown'],
    ['US only', 'India', 'restricted'],
    ['India, Canada', 'India', 'supported']
  ])('handles %s for %s', (location, country, expected) => expect(locationStatus(location, country)).toBe(expected));
  it('rejects local, credentialed and non-HTTPS audit URLs', () => {
    for (const url of ['http://example.com', 'https://127.0.0.1', 'https://localhost',
      'https://user:pass@example.com', 'https://[::1]', 'https://10.1.2.3']) expect(allowedLink(url)).toBe(false);
    expect(allowedLink('https://example.com/job')).toBe(true);
    expect(publicAddress('::ffff:127.0.0.1')).toBe(false);
    expect(publicAddress('192.168.1.1')).toBe(false);
    expect(publicAddress('8.8.8.8')).toBe(true);
  });
  it('treats blocking and transient failures as inconclusive', () => {
    expect([200, 404, 410, 403, 429, 503].map(linkResult))
      .toEqual(['reachable', 'missing', 'missing', 'inconclusive', 'inconclusive', 'inconclusive']);
  });
  it('recognizes desirable skill headings without promoting alternatives', () => {
    expect(classifySkillEvidence('Desirable Skills, Knowledge, and Experience\nGraphQL experience\nPython or Java')).toEqual({
      GraphQL: 'preferred', Python: 'mentioned', Java: 'mentioned'
    });
    expect(classifySkillEvidence('Requirements\nPython or Java')).toEqual({ Python: 'mentioned', Java: 'mentioned' });
  });
});
