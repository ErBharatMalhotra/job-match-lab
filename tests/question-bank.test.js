import { describe, expect, it } from 'vitest';
import { runInNewContext } from 'node:vm';
import { QUESTION_BANK, selectQuestions } from '../src/lib/question-bank.js';
import { createBankSession, finishBankSession, scoreBankSession } from '../src/lib/bank-session.js';
import { EXECUTABLE_TASKS } from '../src/lib/executable-practice.js';

describe('practice library', () => {
  it('contains the advertised categories and valid, uniquely identified exercises', () => {
    const counts = Object.fromEntries([...new Set(QUESTION_BANK.map(q => q.category))]
      .map(c => [c, QUESTION_BANK.filter(q => q.category === c).length]));
    expect(counts).toEqual({ Aptitude:300, 'Logical reasoning':300, English:250, 'Work scenarios':250,
      'Work preferences':100, 'Company cases':150, 'Coding & SQL':100 });
    expect(new Set(QUESTION_BANK.map(q => q.id)).size).toBe(1450);
    for (const q of QUESTION_BANK) {
      expect(q.prompt.length).toBeGreaterThan(15);
      if (q.options) expect(new Set(q.options).size, q.id).toBe(q.options.length);
      if (q.type === 'choice') expect(q.correct >= 0 && q.correct < q.options.length, q.id).toBe(true);
      if (q.type === 'written') expect(q.rubric.length).toBeGreaterThan(0);
    }
  });
  it('filters and shuffles a mock and scores only objective answers', () => {
    const selected = selectQuestions({ category:'Aptitude', difficulty:'Foundation', count:5 }, () => 0.3);
    expect(selected).toHaveLength(5);
    expect(selected.every(q => q.category === 'Aptitude' && q.difficulty === 'Foundation')).toBe(true);
    const preference = QUESTION_BANK.find(q => q.type === 'preference');
    const session = createBankSession([selected[0], preference], true, 1000, () => 0.2);
    session.answers[selected[0].id] = selected[0].correct;
    session.answers[preference.id] = 0;
    expect(scoreBankSession(session)).toMatchObject({ correct:1, total:1 });
    expect(session.deadline).toBe(121000);
    const done = finishBankSession({ bankSession:session, other:1 }, 121001);
    expect(done.bankSession).toBeNull();
    expect(done.bankHistory[0].expired).toBe(true);
    expect(done.other).toBe(1);
  });
  it('validates all generated JavaScript fixtures with independent solutions', () => {
    const solutions = {
      'js-dedupe':'ids => [...new Set(ids)]',
      'js-capacity':'(capacity, bookings) => Math.max(0, capacity - bookings.reduce((a,b) => a+b, 0))',
      'js-window':'(counts, width) => width < 1 || width > counts.length ? 0 : Math.max(...counts.slice(width-1).map((_,i) => counts.slice(i,i+width).reduce((a,b) => a+b, 0)))',
      'js-runs':'values => values.reduce((s,v,i) => { const run = i && v === values[i-1] ? s.run+1 : 1; return {run, max:Math.max(s.max,run)} }, {run:0,max:0}).max'
    };
    for (const task of EXECUTABLE_TASKS.filter(t => t.variant && t.language === 'JavaScript')) {
      if (task.id.startsWith('js-threshold-')) continue;
      const key = task.id.replace(/-\d+$/, '');
      const fn = runInNewContext('(' + solutions[key] + ')');
      for (const test of task.cases) expect(JSON.stringify(fn(...test.args)), task.id).toBe(JSON.stringify(test.expected));
    }
    for (const task of EXECUTABLE_TASKS.filter(t => t.id.startsWith('js-threshold-'))) {
      const threshold = (Number(task.id.split('-').at(-1)) + 2) * 10;
      for (const test of task.cases) expect(test.args[0].filter(n => n >= threshold)).toEqual(test.expected);
    }
  });
});
