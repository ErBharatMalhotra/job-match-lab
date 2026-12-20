import { describe, expect, it } from 'vitest';
import { suggestWording } from '../src/lib/resume.js';

describe('grounded resume wording', () => {
  it('preserves the supplied skills and numbers', () => {
    expect(suggestWording('Built 3 React dashboards.')).toBe('Developed 3 React dashboards.');
  });
  it('leaves unsupported sentence structures unchanged', () => {
    expect(suggestWording('Maintained a Python service.')).toBe('Maintained a Python service.');
  });
  it('preserves the contribution level', () => {
    expect(suggestWording('Helped build a service.')).toBe('Contributed to building a service.');
  });
});
