import { describe, expect, it } from 'vitest';
import { applicationQueue } from '../src/lib/application-queue.js';

const entry = (status, followUp) => ({ status, followUp, job:{ title:'Role', company:'Company' } });
describe('application action queue', () => {
  it('orders due follow-ups, changed listings and preparation without duplicating roles', () => {
    const saved = { closed:entry('Closed', { date:'2026-12-01' }), today:entry('Applied', { date:'2026-12-25', action:'Email recruiter' }),
      overdue:entry('Interview', { date:'2026-12-24' }), changed:entry('Preparing'), prep:entry('Preparing'), saved:entry('Saved'),
      future:entry('Applied', { date:'2026-12-28' }), offer:entry('Offer') };
    const reviews = new Map([['changed', { state:'changed' }], ['closed', { state:'changed' }], ['today', { state:'changed' }]]);
    const queue = applicationQueue(saved, reviews, '2026-12-25');
    expect(queue.map(a => a.id)).toEqual(['overdue','today','changed','prep','saved','future','offer']);
    expect(queue[1]).toMatchObject({ kind:'followup', detail:'Email recruiter', date:'2026-12-25' });
    expect(queue[2].kind).toBe('listing');
  });
  it('does not invent deadlines or interpret an unverified listing as changed', () => {
    const queue = applicationQueue({ a:entry('Applied'), b:entry('Interview'), c:entry('Closed') },
      new Map([['a', { state:'unverified' }]]), '2026-12-25');
    expect(queue.map(a => [a.id, a.label])).toEqual([['b','Prepare interview'],['a','Set a follow-up']]);
    expect(queue.every(a => !a.date)).toBe(true);
  });
});
