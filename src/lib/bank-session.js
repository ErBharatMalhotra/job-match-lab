import { QUESTION_BANK } from './question-bank.js';

const byId = new Map(QUESTION_BANK.map(q => [q.id, q]));
export const bankQuestion = id => byId.get(id);
// A saved session may refer to a question removed or changed in a later release.
export function compatibleBankSession(session) {
  return !!session && Array.isArray(session.items) && session.items.length > 0 &&
    Number.isInteger(session.index) && session.index >= 0 && session.index < session.items.length &&
    session.items.every(item => {
      const question = bankQuestion(item.id);
      if (!question || question.type === 'executable' || !Array.isArray(item.order)) return false;
      const length = question.options?.length || 0;
      return item.order.length === length && new Set(item.order).size === length &&
        item.order.every(index => Number.isInteger(index) && index >= 0 && index < length);
    });
}
export function createBankSession(questions, timed = false, now = Date.now(), random = Math.random) {
  return {
    id: 'bank-' + now, index:0, answers:{}, deadline:timed ? now + questions.length * 60000 : null,
    items:questions.map(q => {
      const order = Array.from({ length:q.options?.length || 0 }, (_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]];
      }
      return { id:q.id, order };
    })
  };
}
export function scoreBankSession(session) {
  const rows = (session?.items || []).map(item => {
    const question = bankQuestion(item.id);
    if (!question) return null;
    const answer = session.answers[item.id];
    return { question, answer, correct:question.type === 'choice' ? answer === question.correct : null };
  }).filter(Boolean);
  const scored = rows.filter(row => row.correct !== null);
  return { rows, correct:scored.filter(row => row.correct).length, total:scored.length };
}
export function finishBankSession(store, now = Date.now()) {
  if (!store.bankSession) return store;
  const session = store.bankSession;
  const finished = { ...session, finishedAt:now, expired:!!session.deadline && now >= session.deadline };
  return { ...store, bankSession:null, bankHistory:[finished, ...(store.bankHistory || [])].slice(0, 10) };
}
