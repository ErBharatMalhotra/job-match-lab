import { describe, expect, it } from 'vitest';
import { decisionBrief } from '../src/lib/decision-brief.js';
import { buildDecision } from '../src/lib/decision.js';

const now = Date.parse('2026-12-24T12:00:00Z');
const profile = { name: 'Private Person', country: 'India', skills: ['SQL'], bullets: ['Private experience'], isSample: true };
const job = { id: 'a', title: 'Data Analyst', company: 'Acme', source: 'Feed',
  url: 'https://example.com/job(1)', location: 'India', field: 'Data & Analytics',
  skills: ['SQL', 'Python'], skillEvidence: { SQL: 'required', Python: 'required' },
  feedState: 'seen', lastSeenAt: '2026-12-24T11:00:00Z' };
const settings = { field: 'all', query: '', budget: 40, costs: { Python: 12 }, basis: 'required' };
describe('decision brief', () => {
  it('includes explicit stress-test assumptions in the offline brief', () => {
    const boundedSettings = { ...settings, upperCosts: { Python: 18, invalid: 999 } };
    const result = buildDecision([job], profile, { ...boundedSettings, now });
    const brief = decisionBrief(result, profile, boundedSettings, now);
    expect(brief).toContain('Stress-test upper estimates (hours, before nominal floor): Python 18');
    expect(brief).not.toContain('invalid');
  });
  it('exports actual plan evidence and excludes private profile fields', () => {
    const result = buildDecision([job], profile, { ...settings, now });
    const brief = decisionBrief(result, profile, settings, now);
    expect(brief).toContain('Sample profile');
    expect(brief).toContain('Python · 12 estimated hours');
    expect(brief).toContain('Additional listings with hypothetical skills (1)');
    expect(brief).toContain('https://example.com/job%281%29');
    expect(brief).toContain('All compared cues: SQL, Python');
    expect(brief).not.toContain('Private Person');
    expect(brief).not.toContain('Private experience');
  });
  it('escapes provider text and excludes unsafe links', () => {
    const result = { basis: 'required', budget: 0, hours: 0, selected: [], newly: [],
      apply: [{ ...job, title: '<script>\n# Heading', url: 'javascript:alert(1)', listingReview: { labels: { SQL: 'required' } } }] };
    const brief = decisionBrief(result, profile, settings, now);
    expect(brief).toContain('&lt;script&gt;');
    expect(brief).not.toContain('<script>');
    expect(brief).not.toContain('javascript:');
    expect(brief).toContain('Includes local cue reviews.');
    expect(brief).toContain('Original listing link unavailable.');
  });
  it('handles an empty plan and all-mentions basis', () => {
    const brief = decisionBrief({ basis: 'mentions', budget: 0, hours: 0, selected: [], apply: [], newly: [] }, profile, settings, now);
    expect(brief).toContain('Coverage basis: all mentions');
    expect(brief).toContain('No additional skills selected.');
    expect(brief).toContain('No comparable listings');
  });
});
