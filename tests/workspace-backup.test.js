import { describe, expect, it } from 'vitest';
import { BACKUP_KEYS, MAX_BACKUP_BYTES, createWorkspaceBackup, parseWorkspaceBackup, restoreWorkspaceBackup, backupSummary } from '../src/lib/workspace-backup.js';
import { createPracticeAttempt } from '../src/lib/practice-engine.js';
import { createBankSession } from '../src/lib/bank-session.js';
import { QUESTION_BANK } from '../src/lib/question-bank.js';
import { createApplication } from '../src/lib/application-activity.js';

const job = { id: 'job-1', title: 'Example role', company: 'Example', url: 'https://example.com/job',
  location: 'India', source: 'Example', skills: ['SQL'] };
const workspace = () => ({
  'jml-profile': { name: 'Example', country: 'India', skills: ['SQL'], bullets: ['Confirmed work'] },
  'jml-saved': { [job.id]: createApplication(job, 1000) },
  'jml-versions': { general: { sourceBullets: ['Confirmed work'], selected: [0], overrides: {} } },
  'jml-decision': {}, 'jml-kits': { [job.id]: { letters: {}, notes: {}, completed: {}, date: '', minutes: 60 } },
  'jml-kit-target': { job }, 'jml-searches': { items: [] }, 'jml-scenarios': {},
  'jml-assessments': { active: createPracticeAttempt('shl', 'study', 1000, () => 0.5, 'attempt'),
    history: [], bankSession: createBankSession(QUESTION_BANK.slice(0, 2), false, 1000, () => 0.5) }
});
function storage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { data, getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
}

describe('private workspace backups', () => {
  it('restores legacy version 1 backups and validates listing reviews', () => {
    const backup = JSON.parse(createWorkspaceBackup(workspace()));
    delete backup.data['jml-listing-reviews'];
    const legacy = parseWorkspaceBackup(JSON.stringify(backup));
    expect(legacy.data['jml-listing-reviews']).toEqual({});
    legacy.data['jml-listing-reviews'] = { x: { fingerprint: 'v1', labels: { SQL: 'invented' } } };
    expect(() => parseWorkspaceBackup(JSON.stringify(legacy))).toThrow();
  });
  it('round trips real workspace structures without including unrelated storage', () => {
    const input = workspace();
    input['jml-profile'].contact = 'example@example.com';
    input['auth-token'] = 'must never be exported';
    const text = createWorkspaceBackup(input, '2026-12-23T00:00:00Z');
    expect(text).not.toContain('must never be exported');
    const backup = parseWorkspaceBackup(text);
    expect(Object.keys(backup.data)).toEqual(BACKUP_KEYS);
    expect(backupSummary(backup)).toEqual({ applications: 1, resumeVersions: 1, savedSearches: 0, practiceSessions: 0 });
    const store = storage({ 'other-account:jml-profile': 'untouched' });
    restoreWorkspaceBackup(backup, store, key => 'account:' + key);
    expect(JSON.parse(store.getItem('account:jml-saved'))).toEqual(input['jml-saved']);
    expect(store.getItem('other-account:jml-profile')).toBe('untouched');
  });

  it('rejects malformed, unsafe and incompatible files before writing', () => {
    const valid = JSON.parse(createWorkspaceBackup(workspace()));
    for (const mutate of [
      b => { b.version = 2; },
      b => { b.data['jml-saved']['job-1'].job.url = 'javascript:alert(1)'; },
      b => { b.data['jml-assessments'].active = { questions: [] }; },
      b => { b.data['jml-assessments'].history = [{ questions: [] }]; },
      b => { b.data['jml-assessments'].active.answers = { missing: 0 }; },
      b => { b.data['jml-assessments'].active.questions[0].options = []; },
      b => { b.data['jml-assessments'].bankSession.items[0].order = [0, 0]; },
      b => { b.data['jml-assessments'].bankSession.items[0].order = [-1]; },
      b => { b.data['jml-assessments'].bankSession.answers = { missing: 0 }; },
      b => { b.data['jml-saved']['job-1'].job.changes = [{ addedSkills: null }]; },
      b => { b.data['jml-saved']['job-1'].job.alternates = [{ id:'alt', source:'Other', url:'https://example.com/alt', title:'Role', company:'Example', skills:['SQL'], skillEvidence:[] }]; },
      b => { b.data['jml-saved']['job-1'].job.alternates = [{ id:'alt', source:'Other', url:'https://example.com/alt', title:'Role', skills:['SQL'] }]; },
      b => { b.data['jml-versions'].general.selected = [0, 0]; },
      b => { b.data['jml-versions'].general.selected = [-1]; },
      b => { b.data['jml-versions'].general.overrides = { '9':'Missing bullet' }; },
      b => { b.data['jml-versions'].general.overrides = { '01':'Invalid index' }; },
      b => { b.data['jml-profile'].skillProofs = { SQL: { note: {} } }; },
      b => { b.data['jml-profile'].skills = {}; },
      b => { b.data['jml-kits'].bad = { letters: null }; }
    ]) {
      const copy = structuredClone(valid); mutate(copy);
      const text = JSON.stringify(copy);
      expect(() => parseWorkspaceBackup(text)).toThrow();
    }
    expect(() => parseWorkspaceBackup('{"__proto__":{}')).toThrow();
    const poisoned = JSON.stringify(valid).replace('"country":"India"', '"country":"India","__proto__":{}');
    expect(() => parseWorkspaceBackup(poisoned)).toThrow();
    expect(() => parseWorkspaceBackup(' '.repeat(MAX_BACKUP_BYTES + 1))).toThrow(/4 MB/);
  });

  it('uses compact JSON when formatting alone would exceed the import limit', () => {
    const input = workspace();
    input['jml-profile'].bullets = Array(10000).fill('x'.repeat(412));
    const text = createWorkspaceBackup(input, '2026-12-25T00:00:00Z');
    expect(new TextEncoder().encode(text).byteLength).toBeLessThanOrEqual(MAX_BACKUP_BYTES);
    expect(text).toBe(JSON.stringify(JSON.parse(text)));
    expect(parseWorkspaceBackup(text).data['jml-profile'].bullets).toEqual(input['jml-profile'].bullets);
  });

  it('still rejects backups whose compact UTF-8 representation exceeds the limit', () => {
    const input = workspace();
    input['jml-profile'].bullets = Array(10000).fill('é'.repeat(220));
    expect(() => createWorkspaceBackup(input)).toThrow(/4 MB/);
  });

  it('preserves full and legacy link-only alternate observations', () => {
    const input = workspace();
    input['jml-saved']['job-1'].job.alternates = [
      { id:'legacy', source:'Legacy', url:'https://example.com/legacy' },
      { ...job, id:'other', source:'Other', skillEvidence:{ SQL:'required' } }
    ];
    expect(parseWorkspaceBackup(createWorkspaceBackup(input)).data['jml-saved']).toEqual(input['jml-saved']);
  });

  it('round trips an answered practice attempt and bank session', () => {
    const input = workspace();
    const active = input['jml-assessments'].active;
    active.answers[active.questions[0].id] = 0;
    const bank = input['jml-assessments'].bankSession;
    bank.answers[bank.items[0].id] = 0;
    expect(parseWorkspaceBackup(createWorkspaceBackup(input)).data['jml-assessments'])
      .toEqual(input['jml-assessments']);
  });

  it('rolls back partial writes on quota errors', () => {
    const backup = parseWorkspaceBackup(createWorkspaceBackup(workspace()));
    const store = storage({ 'scope:jml-profile': 'old', unrelated: 'keep' });
    const write = store.setItem;
    store.setItem = (key, value) => { if (key === 'scope:jml-versions') throw Error('quota'); write(key, value); };
    expect(() => restoreWorkspaceBackup(backup, store, key => 'scope:' + key)).toThrow(/previous workspace was restored/);
    expect([...store.data]).toEqual([['unrelated', 'keep'], ['scope:jml-profile', 'old']]);
  });
});
