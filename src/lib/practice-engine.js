import { getPracticePack } from './practice-packs.js';

export const PRACTICE_SECONDS = 360;
const shuffled = (items, random) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};
export function createPracticeAttempt(packId, mode, time = Date.now(), random = Math.random, id = crypto.randomUUID()) {
  const pack = getPracticePack(packId);
  if (!pack || !['study', 'timed'].includes(mode)) return null;
  const questions = shuffled(pack.questions.map((question, index) => {
    const options = shuffled(question.options.map((text, original) => ({ text, original })), random);
    return { id: pack.id + '-' + index, topic: question.topic, prompt: question.prompt,
      options: options.map(option => option.text), correct: options.findIndex(option => option.original === question.correct),
      explanation: question.explanation };
  }), random);
  return { id, packId, mode, questions, answers: {}, index: 0, startedAt: time,
    deadline: mode === 'timed' ? time + PRACTICE_SECONDS * 1000 : null };
}
export function scorePractice(attempt) {
  const rows = attempt.questions.map(question => {
    const answer = attempt.answers[question.id];
    const answered = Number.isInteger(answer) && answer >= 0 && answer < question.options.length;
    return { ...question, answer: answered ? answer : null, correctAnswer: answered && answer === question.correct };
  });
  return { rows, total: rows.length, answered: rows.filter(row => row.answer !== null).length,
    correct: rows.filter(row => row.correctAnswer).length };
}
export function updatePractice(store, action, time = Date.now(), random = Math.random, id) {
  const current = store?.active || null;
  const history = Array.isArray(store?.history) ? store.history : [];
  const base = { ...store, history };
  const finish = (attempt, reason) => ({ ...base, active: null, history: [
    { ...attempt, finishedAt: time, reason }, ...history.filter(item => item.id !== attempt.id)
  ].slice(0, 30) });
  if (current?.deadline && time >= current.deadline) return finish(current, 'time');
  if (action.type === 'start' && !current) {
    const active = createPracticeAttempt(action.packId, action.mode, time, random, id);
    return { ...base, active };
  }
  if (!current) return { ...base, active: null };
  if (action.type === 'discard') return { ...base, active: null };
  if (action.type === 'finish') return finish(current, 'submitted');
  if (action.type === 'answer') {
    const question = current.questions.find(item => item.id === action.questionId);
    if (!question || !Number.isInteger(action.answer) || action.answer < 0 || action.answer >= question.options.length)
      return { ...base, active: current };
    return { ...base, active: { ...current, answers: { ...current.answers, [question.id]: action.answer } } };
  }
  if (action.type === 'navigate' && Number.isInteger(action.index) && action.index >= 0 && action.index < current.questions.length)
    return { ...base, active: { ...current, index: action.index } };
  return { ...base, active: current };
}
