import { writeFile } from 'node:fs/promises';
import { COMPANY_PATHS, PUBLISHED_EXAMPLES } from '../src/lib/company-paths.js';

const lines = [
  '# Company practice source register', '',
  'The public source provides context for each suggested role. A published example',
  'is recorded only where a specific process or assessment description was reviewed.',
  'Other entries link to career guidance or an overview. Exact rounds remain unknown.',
  'Practice tasks are original and independent. They do not reproduce employer tests.',
  'Regional and historical examples may change. Check the candidate invitation.', '',
  'Published examples reviewed 22 December 2026. Links can move or restrict automated access.', ''
];
for (const path of COMPANY_PATHS) {
  lines.push('## ' + path.name, '', '**Suggested role** ' + path.role.trim(), '',
    '**Source** [' + path.name + ' public guidance](' + path.source + ')', '',
    '**Scope** ' + path.scope, '',
    '**Published example** ' + (PUBLISHED_EXAMPLES[path.id] || 'Exact rounds unverified.'), '',
    '**Suggested practice** ' + path.stages.join(', ') + ', optional work preferences, role exercise.', '');
}
await writeFile(new URL('../docs/COMPANY-PATHS.md', import.meta.url), lines.join('\n'));
console.log('Wrote source register for', COMPANY_PATHS.length, 'paths.');
