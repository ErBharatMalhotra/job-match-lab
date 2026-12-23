import { describe, expect, it } from 'vitest';
import { fieldCoverage } from '../src/lib/field-coverage.js';

describe('field coverage', () => {
  it('separates recent and retained records and attributes sources', () => {
    const report = fieldCoverage({ generatedAt: '2026-01-02T00:00:00Z', jobs: [
      { title: 'Software engineer', source: 'A', lastSeenAt: '2026-01-01T00:00:00Z' },
      { title: 'Software engineer', source: 'A', lastSeenAt: '2026-01-01T00:00:00Z', feedState: 'source_unavailable' },
      { title: 'Accountant', source: 'B', lastSeenAt: '2026-01-01T00:00:00Z' }
    ] });
    expect(report.fields.Technology).toEqual({ recent: 1, retained: 1, sources: { a: { recent: 1, retained: 1 } } });
    expect(report.fields['Finance & Accounting'].recent).toBe(1);
  });
  it('rejects an invalid snapshot time', () => {
    expect(() => fieldCoverage({ generatedAt: 'bad' })).toThrow('Invalid snapshot time');
  });
});
