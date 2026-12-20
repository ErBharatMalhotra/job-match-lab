import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const labelsText = read('evidence/benchmarks/skill-holdout-cases.json');
const labels = JSON.parse(labelsText);
const report = JSON.parse(read('evidence/benchmarks/skill-holdout-results.json'));

describe('frozen external skill study', () => {
  it('binds results to the frozen labels and snapshot', () => {
    expect(report.labelsSha256).toBe(createHash('sha256').update(labelsText).digest('hex'));
    expect(report.snapshotSha256).toBe(labels.snapshotSha256);
    expect(report.baselineCommit).toBe(labels.baselineCommit);
  });
  it('accounts for each selected cue and its outcome', () => {
    const expected = labels.cases.flatMap(row => Object.entries(row.expected)
      .map(([skill, label]) => ({ id: row.id, board: row.board, skill, expected: label })));
    expect(report.results.map(({ id, board, skill, expected }) => ({ id, board, skill, expected }))).toEqual(expected);
    for (const row of report.results) expect(row.passed).toBe(row.actual === row.expected);
    expect(report.total).toBe(expected.length);
    expect(report.correct).toBe(report.results.filter(row => row.passed).length);
    for (const [label, stats] of Object.entries(report.perClass)) {
      const tp = report.results.filter(row => row.expected === label && row.actual === label).length;
      const support = report.results.filter(row => row.expected === label).length;
      const predicted = report.results.filter(row => row.actual === label).length;
      expect(stats).toEqual({ support, predicted, truePositive: tp,
        precision: predicted ? tp / predicted : null, recall: support ? tp / support : null });
    }
  });
});
