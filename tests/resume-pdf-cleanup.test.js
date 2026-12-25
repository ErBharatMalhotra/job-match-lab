import { describe, expect, it, vi } from 'vitest';
import { readPdfPages } from '../src/lib/resume-import.js';

describe('PDF import cleanup', () => {
  it('destroys the loading task when opening a damaged PDF fails', async () => {
    const error = new Error('Invalid PDF');
    const task = { promise: Promise.reject(error), destroy: vi.fn().mockResolvedValue(undefined) };
    await expect(readPdfPages(task)).rejects.toBe(error);
    expect(task.destroy).toHaveBeenCalledOnce();
  });
  it('destroys the task when a PDF exceeds the page limit', async () => {
    const task = { promise: Promise.resolve({ numPages: 31 }), destroy: vi.fn().mockResolvedValue(undefined) };
    await expect(readPdfPages(task)).rejects.toThrow('30 pages');
    expect(task.destroy).toHaveBeenCalledOnce();
  });
});
