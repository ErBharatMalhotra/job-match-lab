import { describe, expect, it } from 'vitest';
import { EXTERNAL_STARTUP_BOARDS } from '../src/lib/external-job-boards.js';

describe('external startup boards', () => {
  it('links only to the official HTTPS job pages', () => {
    expect(EXTERNAL_STARTUP_BOARDS.map(b => new URL(b.url).hostname)).toEqual(['wellfound.com', 'www.ycombinator.com']);
    for (const board of EXTERNAL_STARTUP_BOARDS) {
      const url = new URL(board.url);
      expect(url.protocol).toBe('https:');
      expect(url.pathname).toBe('/jobs');
      expect(board.name && board.description).toBeTruthy();
    }
  });
});
