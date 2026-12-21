import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const canonical = text => text.replace(/\r\n/g, '\n');
const read = path => canonical(readFileSync('evidence/benchmarks/' + path + '.json', 'utf8'));
const report = JSON.parse(read('qualification-followup'));
describe('qualification review evidence', () => {
  for (const [index, name] of ['decision-cue-labels', 'qualification-followup-labels'].entries()) {
    it('accounts for selected labels in ' + name, () => {
      const text = read(name), labels = JSON.parse(text), study = report.studies[index];
      expect(study.labelsSha256).toBe(createHash('sha256').update(text).digest('hex'));
      const expected = labels.labels.flatMap(row => [
        ...(row.required || []).map(skill => ({ id: row.id, skill, expectedRequired: true })),
        ...(row.notRequired || []).map(skill => ({ id: row.id, skill, expectedRequired: false }))
      ]);
      expect(study.rows.map(({ id, skill, expectedRequired }) => ({ id, skill, expectedRequired }))).toEqual(expected);
      for (const [side, key] of [['baseline', 'before'], ['candidate', 'after']]) {
        expect(study[side]).toEqual({
          requiredCorrect: study.rows.filter(r => r.expectedRequired && r[key] === 'required').length,
          requiredTotal: study.rows.filter(r => r.expectedRequired).length,
          falseRequired: study.rows.filter(r => !r.expectedRequired && r[key] === 'required').length,
          nonRequiredTotal: study.rows.filter(r => !r.expectedRequired).length
        });
      }
    });
  }
});
