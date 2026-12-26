import { describe, expect, it } from 'vitest';
import { compareDecisionReplay, createDecisionReplay, validDecisionReplay } from '../src/lib/decision-replay.js';
import { decisionSettings } from '../src/lib/decision.js';

const job = id => ({ id, title:'Analyst ' + id, source:'Feed', url:'https://example.com/' + id });
const profile = { country:'India', skills:['SQL'] };
const settings = decisionSettings();
const snapshot = (apply, newly, selected = []) => createDecisionReplay({ apply:apply.map(job), newly:newly.map(job),
  selected, basis:'required' }, profile, settings, 1700000000000);

describe('decision replay', () => {
  it('tracks gains, losses and transitions separately', () => {
    const a = snapshot(['a'], ['b']);
    const b = snapshot(['b'], ['c'], ['Python']);
    const diff = compareDecisionReplay(a, b);
    expect(diff.gained.map(r => r.id)).toEqual(['c']);
    expect(diff.lost.map(r => r.id)).toEqual(['a']);
    expect(diff.changed).toMatchObject([{ id:'b', previousState:'plan', state:'now' }]);
    expect(diff.skillsAdded).toEqual(['Python']);
    expect(diff.scopeChanged).toBe(true);
  });
  it('rejects unsafe or duplicate snapshots and preserves the original', () => {
    const a = snapshot(['a'], []);
    expect(validDecisionReplay(a)).toBe(true);
    expect(validDecisionReplay({ ...a, rows:[...a.rows, ...a.rows] })).toBe(false);
    expect(validDecisionReplay({ ...a, rows:[{ ...a.rows[0], url:'javascript:alert(1)' }] })).toBe(false);
    expect(compareDecisionReplay(a, null)).toBeNull();
    expect(compareDecisionReplay(a, a).scopeChanged).toBe(false);
  });
});
