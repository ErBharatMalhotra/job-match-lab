import { readFile, writeFile } from 'node:fs/promises';
import { fieldCoverage } from '../src/lib/field-coverage.js';

const snapshot = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const report = fieldCoverage(snapshot);
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) {
  const saved = await readFile('evidence/benchmarks/field-coverage.json', 'utf8');
  if (saved.replace(/\r\n/g, '\n') !== output) throw new Error('Field coverage report is out of date');
} else {
  await writeFile('evidence/benchmarks/field-coverage.json', output);
}
console.table(Object.entries(report.fields).map(([field, row]) => ({ field, recent: row.recent, retained: row.retained, recentSources: Object.values(row.sources).filter(s => s.recent).length })));
