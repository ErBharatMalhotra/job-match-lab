import { describe, expect, it } from 'vitest';
import { compatibleBankSession, createBankSession } from '../src/lib/bank-session.js';
import { QUESTION_BANK } from '../src/lib/question-bank.js';

describe('saved bank compatibility', () => {
  it('accepts current choice and written questions', () => {
    const questions = ['choice', 'written'].map(type => QUESTION_BANK.find(q => q.type === type));
    expect(compatibleBankSession(createBankSession(questions, false, 1000, () => 0.5))).toBe(true);
  });
  it('detects removed questions and changed option orders', () => {
    const question = QUESTION_BANK.find(q => q.type === 'choice');
    const session = createBankSession([question], false, 1000, () => 0.5);
    expect(compatibleBankSession({ ...session, items: [{ id: 'removed', order: [] }] })).toBe(false);
    expect(compatibleBankSession({ ...session, items: [{ id: question.id, order: [0, 0] }] })).toBe(false);
    expect(compatibleBankSession({ ...session, index: 1 })).toBe(false);
  });
});
