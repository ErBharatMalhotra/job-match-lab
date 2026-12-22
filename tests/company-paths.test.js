import { describe, expect, it } from 'vitest';
import { COMPANY_PATHS, PUBLISHED_EXAMPLES, STAGE_LABELS } from '../src/lib/company-paths.js';
import { EXERCISES, getCompanyStages } from '../src/lib/company-exercises.js';
import { compareRows, EXECUTABLE_TASKS } from '../src/lib/executable-practice.js';
import initSqlJs from 'sql.js';

describe('company practice paths', () => {
  it('has 50 unique paths with original role exercises and public links', () => {
    expect(COMPANY_PATHS).toHaveLength(50);
    expect(new Set(COMPANY_PATHS.map(p => p.id)).size).toBe(50);
    expect(new Set(COMPANY_PATHS.map(p => p.brief)).size).toBe(50);
    for (const path of COMPANY_PATHS) {
      expect(new URL(path.source).protocol).toBe('https:');
      expect(path.scope.length).toBeGreaterThan(20);
      expect(path.rubric).toHaveLength(3);
      const stages = getCompanyStages(path);
      expect(stages.at(-1).type).toBe('capstone');
      expect(stages.at(-1).tasks[0].prompt).toContain(path.brief);
      for (const stage of stages) {
        expect(STAGE_LABELS[stage.type]).toBeTruthy();
        expect(stage.tasks.length).toBeGreaterThan(0);
        for (const task of stage.tasks) {
          expect(task.prompt.length).toBeGreaterThan(20);
          if (task.type === 'choice') expect(task.correct).toBeLessThan(task.options.length);
          if (task.type === 'written') expect(task.rubric.length).toBeGreaterThan(0);
        }
      }
    }
    expect(Object.keys(PUBLISHED_EXAMPLES).every(id => COMPANY_PATHS.some(p => p.id === id))).toBe(true);
  });
  it('has valid exercise banks for every suggested stage', () => {
    for (const path of COMPANY_PATHS) for (const type of path.stages) {
      expect(EXERCISES[type].length).toBeGreaterThanOrEqual(2);
      expect(STAGE_LABELS[type]).toBeTruthy();
    }
  });
  it('validates executable task fixtures against SQLite', async () => {
    const SQL = await initSqlJs();
    const solutions = {
      'ticket-counts':'SELECT owner, COUNT(*) FROM tickets GROUP BY owner ORDER BY owner',
      'customer-orders':'SELECT c.name, COUNT(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id=c.id GROUP BY c.id,c.name ORDER BY c.name',
      'sales-total':'SELECT region, SUM(amount) FROM sales GROUP BY region HAVING SUM(amount)>100 ORDER BY region',
      'sql-filter':task => 'SELECT id, amount FROM records WHERE amount >= ' + ((Number(task.id.split('-').at(-1)) + 2) * 10) + ' ORDER BY id',
      'sql-sum':'SELECT region, SUM(amount) FROM records GROUP BY region ORDER BY region',
      'sql-having':task => 'SELECT region, SUM(amount) FROM records GROUP BY region HAVING SUM(amount) > ' + ((Number(task.id.split('-').at(-1)) + 2) * 10 + 5) + ' ORDER BY region',
      'sql-join':'SELECT g.name, COUNT(r.id) FROM regions g LEFT JOIN records r ON r.region=g.name GROUP BY g.name ORDER BY g.name',
      'sql-distinct':'SELECT COUNT(DISTINCT region) FROM records'
    };
    for (const task of EXECUTABLE_TASKS.filter(t => t.language === 'SQL')) {
      expect(task.setups).toHaveLength(task.expected.length);
      task.setups.forEach((setup, i) => {
        const db = new SQL.Database();
        try {
          db.run(setup);
          expect(task.expected[i].length).toBeGreaterThan(0);
          const key = task.variant ? task.id.replace(/-\d+$/, '') : task.id;
          const solution = typeof solutions[key] === 'function' ? solutions[key](task) : solutions[key];
          expect(solution, task.id).toBeTruthy();
          expect(compareRows(db.exec(solution)[0].values, task.expected[i]), task.id).toBe(true);
        } finally { db.close(); }
      });
    }
    expect(compareRows([[1]], [[2]])).toBe(false);
  });
});
