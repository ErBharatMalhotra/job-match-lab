import { describe, expect, it } from 'vitest';
import { practiceImpact, practiceSkills, practiceRecommendations, savePracticeImpact } from '../src/lib/practice-impact.js';

const passed = count => ({ results:Array.from({ length:count }, () => ({ passed:true })) });
describe('practice to job impact', () => {
  it('records only complete passing checks for known tasks', () => {
    expect(practiceImpact('ticket-counts', passed(2), 123)).toEqual({ taskId:'ticket-counts', skill:'SQL', checks:2, completedAt:123 });
    expect(practiceImpact('unique-ids', passed(3), 123)?.skill).toBe('JavaScript');
    expect(practiceImpact('unknown', passed(2))).toBeNull();
    expect(practiceImpact('ticket-counts', passed(1))).toBeNull();
    expect(practiceImpact('ticket-counts', { results:[{ passed:true }, { passed:false }] })).toBeNull();
    expect(practiceImpact('ticket-counts', { error:'failed' })).toBeNull();
  });
  it('deduplicates practice without changing confirmed skills or storing code', () => {
    const impact = practiceImpact('ticket-counts', passed(2), 123);
    const store = savePracticeImpact({ labEvidence:[], other:true }, impact);
    const next = savePracticeImpact(store, { ...impact, completedAt:456 });
    expect(next.labEvidence).toHaveLength(1);
    expect(next.other).toBe(true);
    expect(practiceSkills(next.labEvidence)).toEqual(['SQL']);
    expect(practiceSkills(next.labEvidence, ['SQL'])).toEqual([]);
    expect(store.labEvidence[0].completedAt).toBe(123);
  });
  it('suggests only mapped concepts from missed answers', () => {
    const items = practiceRecommendations([
      { topic:'Algorithms', correctAnswer:false }, { topic:'Algorithms', correctAnswer:false },
      { topic:'Prefix sums', correctAnswer:true }, { topic:'Ownership', correctAnswer:false },
      { topic:'Boundary tests', correctAnswer:false }
    ]);
    expect(items.map(item => item.taskId)).toEqual(['unique-ids', 'capacity']);
  });
});
