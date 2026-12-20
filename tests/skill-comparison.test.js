import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const studies = [
  ['confirmation', 'skill-confirmation-results'], ['final', 'skill-final-results'],
  ['confirmation', 'skill-confirmation-postguard'], ['final', 'skill-final-postguard'],
  ['holdout', 'skill-holdout-postguard']
];
describe('external comparison reports', () => {
  for (const [study, reportName] of studies) it(`validates ${reportName}`, () => {
    const labelText = read(`evidence/benchmarks/skill-${study}-cases.json`);
    const labels = JSON.parse(labelText);
    const report = JSON.parse(read(`evidence/benchmarks/${reportName}.json`));
    expect(report.labelsSha256).toBe(createHash('sha256').update(labelText).digest('hex'));
    expect(report.snapshotSha256).toBe(labels.snapshotSha256);
    const expected = labels.cases.flatMap(row => Object.entries(row.expected)
      .map(([skill, label]) => ({ id: row.id, board: row.board, skill, expected: label })));
    expect(report.results.map(({ id, board, skill, expected }) => ({ id, board, skill, expected }))).toEqual(expected);
    for (const [side, key] of [['baseline', 'before'], ['candidate', 'after']]) {
      expect(report[side].total).toBe(expected.length);
      expect(report[side].correct).toBe(report.results.filter(row => row[key] === row.expected).length);
      for (const [label, stats] of Object.entries(report[side].perClass)) {
        const support = report.results.filter(row => row.expected === label).length;
        const predicted = report.results.filter(row => row[key] === label).length;
        const tp = report.results.filter(row => row.expected === label && row[key] === label).length;
        expect(stats).toEqual({ support, predicted, truePositive: tp,
          precision: predicted ? tp / predicted : null, recall: support ? tp / support : null });
      }
    }
  });
});
