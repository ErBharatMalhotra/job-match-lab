import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
const base = (process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '');
try {
  const page = await browser.newPage({ viewport:{ width:390, height:844 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const now = process.env.TEST_REFERENCE_TIME || new Date().toISOString();
  await page.route('**/jobs-*.json', route => route.fulfill({ json:{ generatedAt:now, sourceStatus:[], jobs:[{
    id:'fixture:gap', source:'Fixture', sourceKey:'fixture', title:'Data analyst', company:'Example',
    location:'India', url:'https://example.com/jobs/gap', skills:['SQL','Python','Excel'],
    skillEvidence:{ SQL:'required', Python:'required', Excel:'required' }, lastSeenAt:now, feedState:'seen', field:'Technology'
  }] } }));
  await page.goto(base + '#simulator', { waitUntil:'networkidle' });
  await page.getByRole('button', { name:/Source health/ }).click();
  await page.getByRole('heading', { name:'Source health' }).waitFor();
  await page.getByRole('button', { name:'Open menu' }).click();
  await page.getByRole('button', { name:'Apply or learn', exact:true }).click();
  await page.getByRole('heading', { name:'Apply now or learn first' }).waitFor();
  assert.equal(await page.getByRole('heading', { name:'Source health' }).count(), 0);
  await page.getByRole('button', { name:'Open menu' }).click();
  await page.getByRole('button', { name:'Skill simulator', exact:true }).click();
  await page.getByLabel('Job field').selectOption('Technology');
  await page.getByLabel('Coverage basis').selectOption('mentions');
  await page.getByLabel('Available hours').fill('65');
  await page.getByRole('button', { name:'+ SQL', exact:true }).click();
  await page.getByRole('heading', { name:'Next skill actions' }).waitFor();
  await page.getByText('Missing cues 3 → 2', { exact:false }).waitFor();
  await page.getByRole('button', { name:'Preview Excel' }).click();
  assert.equal(await page.getByRole('button', { name:'✓ Excel', exact:true }).getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name:'Preview Excel' }).count().then(n => assert.equal(n, 0));
  await page.getByRole('button', { name:'Practice Python' }).click();
  await page.getByRole('heading', { name:'Validate an import batch' }).waitFor();
  await page.getByLabel('Your approach').fill('Validate numbers and retain original indexes.');
  await page.getByLabel('Handle nonnumeric values without crashing').check();
  await page.getByRole('button', { name:'Back to skill simulator' }).click();
  await page.getByRole('button', { name:'✓ SQL', exact:true }).waitFor();
  await page.getByRole('button', { name:'✓ Excel', exact:true }).waitFor();
  assert.equal(await page.getByLabel('Job field').inputValue(), 'Technology');
  assert.equal(await page.getByLabel('Coverage basis').inputValue(), 'mentions');
  assert.equal(await page.getByLabel('Available hours').inputValue(), '65');
  await page.getByRole('button', { name:'Practice Python' }).click();
  assert.equal(await page.getByLabel('Your approach').inputValue(), 'Validate numbers and retain original indexes.');
  assert.equal(await page.getByLabel('Handle nonnumeric values without crashing').isChecked(), true);
  await page.getByRole('button', { name:'Simulate Python in jobs' }).click();
  await page.getByRole('button', { name:'✓ Python', exact:true }).waitFor();
  await page.getByRole('button', { name:'✓ SQL', exact:true }).waitFor();
  await page.getByRole('button', { name:'✓ Excel', exact:true }).waitFor();
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('jml-profile')));
  assert.equal(profile.skills.includes('Python'), false);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  assert.deepEqual(errors, []);
  console.log('Partial action → guided self-review → preserved hypothetical scenario passed.');
} finally { await browser.close(); }
