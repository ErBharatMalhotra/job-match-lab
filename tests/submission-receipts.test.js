import { describe, expect, it } from 'vitest';
import { addSubmissionReceipt, removeSubmissionReceipt, savedResumeStartingText, MAX_SUBMISSION_RECEIPTS } from '../src/lib/submission-receipts.js';
import { createWorkspaceBackup, parseWorkspaceBackup } from '../src/lib/workspace-backup.js';
import { createApplication } from '../src/lib/application-activity.js';

const job = { id:'j', title:'Analyst', company:'Example', source:'Board', url:'https://example.com/j' };
const entry = createApplication(job, 1000);
const draft = { resume:'Actual resume', letter:'Actual letter', confirmed:true };

describe('private submission receipts', () => {
  it('requires confirmation, snapshots listing and text, and preserves status', () => {
    expect(addSubmissionReceipt(entry, { ...draft, confirmed:false })).toBe(entry);
    const next = addSubmissionReceipt(entry, draft, 2000);
    expect(next.status).toBe('Saved');
    expect(next.submissions[0]).toMatchObject({ resume:draft.resume, letter:draft.letter,
      listing:{ title:job.title, url:job.url }, recordedAt:new Date(2000).toISOString() });
    expect(addSubmissionReceipt(next, draft)).toBe(next);
    expect(removeSubmissionReceipt(next, next.submissions[0].id).submissions).toEqual([]);
    expect(entry.submissions).toBeUndefined();
  });
  it('enforces limits without truncating submitted text', () => {
    expect(addSubmissionReceipt(entry, { ...draft, resume:'x'.repeat(50001) })).toBe(entry);
    const full = { ...entry, submissions:Array(MAX_SUBMISSION_RECEIPTS).fill({ resume:'other', letter:'' }) };
    expect(addSubmissionReceipt(full, draft)).toBe(full);
  });
  it('uses only the selected saved version as editable starting text', () => {
    const profile = { name:'Example', skills:['SQL'], bullets:['Current'] };
    const version = { sourceBullets:['First','Second'], selected:[1], overrides:{ 1:'Edited second' } };
    expect(savedResumeStartingText(profile, version)).toContain('Edited second');
    expect(savedResumeStartingText(profile, version)).not.toContain('First');
    expect(savedResumeStartingText({ ...profile, isSample:true }, version)).toBe('');
  });
  it('round trips receipts and rejects malformed receipt imports', () => {
    const saved = addSubmissionReceipt(entry, draft, 2000);
    const workspace = { 'jml-profile':{ name:'Example', country:'India', skills:[], bullets:[] },
      'jml-saved':{ j:saved }, 'jml-versions':{}, 'jml-decision':{}, 'jml-kits':{},
      'jml-kit-target':{ job:null }, 'jml-searches':{ items:[] }, 'jml-scenarios':{}, 'jml-assessments':{} };
    const backup = JSON.parse(createWorkspaceBackup(workspace));
    expect(parseWorkspaceBackup(JSON.stringify(backup)).data['jml-saved'].j.submissions).toEqual(saved.submissions);
    backup.data['jml-saved'].j.submissions[0].listing.url = 'javascript:alert(1)';
    expect(() => parseWorkspaceBackup(JSON.stringify(backup))).toThrow();
  });
});
