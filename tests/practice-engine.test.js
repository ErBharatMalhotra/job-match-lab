import { describe, expect, it } from 'vitest';
import { PRACTICE_PACKS } from '../src/lib/practice-packs.js';
import { createPracticeAttempt, scorePractice, updatePractice, PRACTICE_SECONDS } from '../src/lib/practice-engine.js';
import { setWorkspaceAccount, workspaceKey } from '../src/lib/account-workspace.js';

const fixed = () => 0.31;
describe('assessment practice', () => {
  it('has unique original questions and valid answer keys in every pack', () => {
    const prompts = new Set(), ids = new Set();
    for (const pack of PRACTICE_PACKS) {
      expect(ids.has(pack.id)).toBe(false); ids.add(pack.id);
      expect(pack.questions.length).toBeGreaterThanOrEqual(5);
      for (const q of pack.questions) {
        expect(prompts.has(q.prompt)).toBe(false); prompts.add(q.prompt);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.correct).toBeGreaterThanOrEqual(0);
        expect(q.correct).toBeLessThan(q.options.length);
        expect(q.explanation.length).toBeGreaterThan(20);
      }
    }
    expect(ids.size).toBe(9);
  });
  it('preserves correct answers when shuffling questions and options', () => {
    const attempt = createPracticeAttempt('amazon','study',1000,fixed,'test');
    expect(attempt.deadline).toBeNull();
    for (const question of attempt.questions) {
      const original = PRACTICE_PACKS.find(pack => pack.id === 'amazon').questions[Number(question.id.split('-').at(-1))];
      expect(question.options[question.correct]).toBe(original.options[original.correct]);
      attempt.answers[question.id] = question.correct;
    }
    expect(scorePractice(attempt)).toMatchObject({ total:5, answered:5, correct:5 });
  });
  it('rejects invalid actions and tracks unanswered responses', () => {
    let store = updatePractice({ active:null, history:[] }, { type:'start', packId:'google', mode:'study' }, 1000, fixed, 'test');
    const first = store.active.questions[0];
    store = updatePractice(store, { type:'answer', questionId:first.id, answer:999 }, 1001);
    expect(store.active.answers).toEqual({});
    store = updatePractice(store, { type:'answer', questionId:first.id, answer:first.correct }, 1002);
    store = updatePractice(store, { type:'navigate', index:2 }, 1003);
    expect(store.active.index).toBe(2);
    store = updatePractice(store, { type:'finish' }, 1004);
    expect(store.active).toBeNull();
    expect(scorePractice(store.history[0])).toMatchObject({ total:5, answered:1, correct:1 });
  });
  it('expires timed attempts before accepting late answers', () => {
    const active = createPracticeAttempt('meta','timed',1000,fixed,'timed');
    expect(active.deadline).toBe(1000 + PRACTICE_SECONDS * 1000);
    const question = active.questions[0];
    const store = updatePractice({ active, history:[] }, { type:'answer', questionId:question.id, answer:question.correct }, active.deadline);
    expect(store.active).toBeNull();
    expect(store.history[0].reason).toBe('time');
    expect(scorePractice(store.history[0]).answered).toBe(0);
  });
  it('keeps practice storage scoped to the signed-in workspace', () => {
    setWorkspaceAccount('11111111-1111-4111-8111-111111111111');
    expect(workspaceKey('jml-assessments')).toContain('jml:user:11111111-1111-4111-8111-111111111111:');
    setWorkspaceAccount(null);
    expect(workspaceKey('jml-assessments')).toBe('jml-assessments');
  });
  it('rejects unknown packs and modes', () => {
    expect(createPracticeAttempt('unknown','study',1000,fixed,'x')).toBeNull();
    expect(createPracticeAttempt('amazon','unknown',1000,fixed,'x')).toBeNull();
  });
  it('preserves company path responses and lab drafts through pack actions', () => {
    const original = { active:null, history:[], companyAnswers:{ 'persona:0:0':{ value:'draft' } }, labDrafts:{ test:'code' } };
    let store = updatePractice(original, { type:'start', packId:'amazon', mode:'study' }, 1000, fixed, 'test');
    store = updatePractice(store, { type:'navigate', index:1 }, 1001);
    store = updatePractice(store, { type:'finish' }, 1002);
    expect(store.companyAnswers).toEqual(original.companyAnswers);
    expect(store.labDrafts).toEqual(original.labDrafts);
  });
});
