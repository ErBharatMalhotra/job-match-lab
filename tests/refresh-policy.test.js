import { describe, expect, it } from 'vitest';
import { HOUR, refreshPolicy } from '../src/lib/refresh-policy.js';

const now = Date.parse('2026-12-21T12:00:00Z');
const ago = hours => new Date(now - hours * HOUR).toISOString();
const snapshot = hours => ({ generatedAt: ago(hours), sourceStatus: [{ state: 'ok' }] });

describe('refresh policy', () => {
  it('limits primary attempts including failed attempts', () => {
    expect(refreshPolicy({ mode:'primary', snapshot:{ ...snapshot(30), lastFeedAttemptAt:ago(2) }, now }).allow).toBe(false);
    expect(refreshPolicy({ mode: 'primary', snapshot: snapshot(30), lastAttemptAt: ago(19), now }).allow).toBe(false);
    expect(refreshPolicy({ mode: 'primary', snapshot: snapshot(30), lastAttemptAt: ago(20), now }).allow).toBe(true);
    expect(refreshPolicy({ mode: 'primary', lastAttemptAt: 'invalid', now }).allow).toBe(false);
    expect(refreshPolicy({ mode: 'primary', lastAttemptAt: ago(-1), now }).allow).toBe(false);
  });
  it('recovers only overdue or unhealthy indexes with no active refresh', () => {
    expect(refreshPolicy({ mode: 'recovery', snapshot: snapshot(21), now }).allow).toBe(false);
    expect(refreshPolicy({ mode: 'recovery', snapshot: snapshot(22), now }).allow).toBe(true);
    expect(refreshPolicy({ mode: 'recovery', snapshot: snapshot(30), active: true, now }).allow).toBe(false);
    expect(refreshPolicy({ mode: 'recovery', snapshot: { ...snapshot(1), sourceStatus: [] }, lastAttemptAt: ago(2), now }).allow).toBe(false);
    expect(refreshPolicy({ mode: 'recovery', snapshot: { ...snapshot(1), sourceStatus: [] }, lastAttemptAt: ago(21), now }).allow).toBe(true);
    expect(refreshPolicy({ mode: 'recovery', snapshot: { generatedAt: 'invalid' }, now }).allow).toBe(true);
  });
});
