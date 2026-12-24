import { describe, expect, it } from 'vitest';
import { redactPrivateTerms } from '../scripts/lib/submission-redaction.mjs';

describe('private PDF field redaction', () => {
  it('escapes terms and removes them from URLs and text case-insensitively', () => {
    expect(redactPrivateTerms('Example.Person https://example.org/EXAMPLE.PERSON ExampleXPerson', ['Example.Person']))
      .toBe('[private term redacted] https://example.org/[private term redacted] ExampleXPerson');
    expect(redactPrivateTerms(null)).toBe('Unavailable');
  });
});
