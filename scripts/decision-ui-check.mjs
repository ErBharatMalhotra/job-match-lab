import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { setReferenceTime } from './browser-test-clock.mjs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = process.env.TEST_REFERENCE_TIME || new Date().toISOString();
const make = (id, skills, location = 'India') => ({
  id, title: 'Software Engineer ' + id, company: 'Example ' + id, source: ({ c: 'Provider B', d: 'Provider C' })[id] || 'Provider A',
  url: 'https://example.com/jobs/' + id, field: 'Technology', location,
  feedState: 'seen', lastSeenAt: now, skills,
  skillEvidence: Object.fromEntries(skills.map(skill => [skill, 'required']))
});
const jobs = [make('a', ['React']), make('b', ['React', 'SQL']),
  make('c', ['React', 'Python']), make('d', ['React', 'SQL', 'Python']),
  make('e', ['React'], 'US'), make('f', ['React'], 'Remote')];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await setReferenceTime(page);
  await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Test profile', country: 'India', skills: ['React'], bullets: [], isSample: false
  })));
  await page.route('**/assets/jobs-*.json', route => route.fulfill({
    json: { generatedAt: now, jobs, sourceStatus: [] }
  }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Compare apply and learn' }).click();
  await page.getByRole('heading', { name: 'Apply now or learn first' }).waitFor();
  const replay = page.getByRole('region', { name:'Decision replay' });
  await replay.getByRole('button', { name:'Save replay snapshot' }).click();
  await replay.getByText(/Snapshot ·/).waitFor();
  await replay.getByRole('button', { name:'Apply snapshot skills to current scope' }).click();
  await replay.getByRole('status').getByText('Snapshot skills applied to the current scope.').waitFor();
  await page.waitForFunction(() => !!JSON.parse(localStorage.getItem('jml-decision') || '{}').replay);
  await page.reload({ waitUntil:'networkidle' });
  await replay.getByText(/Snapshot ·/).waitFor();
  await page.getByText('Compare planning strategies', { exact: true }).click();
  await page.getByRole('heading', { name: 'Frequency first' }).waitFor();
  await page.getByRole('heading', { name: 'Cheapest first' }).waitFor();
  assert.equal(await page.locator('.decision-list').nth(0).locator('article').count(), 1);
  await page.getByLabel('Learning hours', { exact: true }).fill('25');
  await replay.getByText('Planning assumptions changed.', { exact:false }).waitFor();
  await page.getByLabel('SQL learning hours').fill('10');
  await page.getByLabel('Python learning hours').fill('15');
  assert.equal(await page.locator('.decision-list').nth(1).locator('article').count(), 3);
  const proof = page.getByRole('region', { name: 'Why this plan changes coverage' });
  await proof.getByRole('heading', { name: 'Software Engineer b · Example b' }).waitFor();
  const example = proof.locator('article').filter({ hasText: 'Software Engineer b' });
  assert.match(await example.innerText(), /Hypothetical additions\s+SQL/);
  assert.equal(await example.getByRole('link', { name: /Open original listing/ }).getAttribute('href'), 'https://example.com/jobs/b');
  await page.getByLabel('Coverage basis').selectOption('mentions');
  await page.getByRole('heading', { name: /Review now/ }).waitFor();
  await page.getByLabel('Coverage basis').selectOption('required');
  assert.ok(page.url().endsWith('#decision'));
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.getByLabel('Learning hours', { exact: true }).inputValue(), '25');
  assert.equal(await page.getByLabel('SQL learning hours').inputValue(), '10');
  assert.equal(await page.locator('.decision-list').nth(1).locator('article').count(), 3);
  await page.getByLabel('Learning hours', { exact: true }).fill('0');
  await proof.getByText(/No additional listing can be explained/).waitFor();
  const step = page.getByRole('heading', { name: 'Cheapest next step' }).locator('..');
  assert.match(await step.innerText(), /10 hours beyond your budget/);
  assert.match(await step.innerText(), /covers 1 more listing/);
  assert.match(await step.innerText(), /0 compared with this plan/);
  assert.equal(await step.getByRole('link').getAttribute('href'), 'https://example.com/jobs/b');
  assert.equal(await page.locator('.decision-list').nth(1).locator('article').count(), 0);
  await page.getByLabel('Role title', { exact: true }).fill('nurse');
  await page.getByText('No listings with all detected required cues covered in this scope.').waitFor();
  await page.getByLabel('Role title', { exact: true }).fill('');
  await page.locator('.decision-list').first().getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'saved to Applications' }).waitFor();
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  assert.equal(await page.locator('.mini-job').count(), 1);
  await page.goBack();
  await page.getByRole('heading', { name: 'Apply now or learn first' }).waitFor();
  await page.getByRole('button', { name: 'Reset plan' }).click();
  assert.equal(await page.getByLabel('Learning hours', { exact: true }).inputValue(), '40');
  await page.getByRole('button', { name: 'Apply or learn', exact: true }).click();
  await page.locator('.decision-list').first().getByRole('button', { name: 'Tailor resume' }).click();
  await page.getByRole('heading', { name: 'Resume studio' }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Apply or learn', exact: true }).click();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const comparison = await browser.newPage();
  await setReferenceTime(comparison);
  await comparison.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Test profile', country: 'India', skills: [], bullets: [], isSample: false
  })));
  const comparisonJobs = [make('a', ['SQL', 'Python']), make('b', ['SQL', 'Python']),
    make('c', ['SQL', 'Python']), make('d', ['Git']), make('e', ['Git'])];
  comparisonJobs.forEach((job, i) => { job.source = i < 3 ? 'Provider A' : i === 3 ? 'Provider B' : 'Provider C'; });
  await comparison.route('**/assets/jobs-*.json', route => route.fulfill({
    json: { generatedAt: now, jobs: comparisonJobs, sourceStatus: [] }
  }));
  await comparison.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#decision', { waitUntil: 'networkidle' });
  await comparison.getByLabel('Learning hours', { exact: true }).fill('20');
  await comparison.getByText('Compare planning strategies', { exact: true }).click();
  const strategies = comparison.locator('details').filter({ hasText: 'Compare planning strategies' }).first();
  assert.match(await strategies.innerText(), /Planner only.*Provider B/s);
  assert.equal(await strategies.getByRole('link', { name: /Software Engineer d/ }).first().getAttribute('href'),
    'https://example.com/jobs/d');
  await comparison.getByLabel('Learning hours', { exact: true }).fill('40');
  await comparison.getByLabel('Planning goal').selectOption('resilient');
  const sensitivity = comparison.getByRole('heading', { name: 'Source sensitivity' }).locator('..');
  assert.match(await sensitivity.innerText(), /1 of 2 additional listings remain/);
  await sensitivity.getByText('Inspect provider counts').click();
  assert.match(await sensitivity.innerText(), /Provider B/);
  await comparison.getByRole('button', { name: 'Use frequency-first plan' }).click();
  await comparison.getByRole('button', { name: 'Restore standard plan' }).waitFor();
  assert.match(await sensitivity.innerText(), /0 of 3 additional listings remain/);
  await comparison.getByRole('button', { name: 'Restore standard plan' }).click();
  assert.match(await sensitivity.innerText(), /1 of 2 additional listings remain/);
  await comparison.reload({ waitUntil: 'networkidle' });
  assert.equal(await comparison.getByLabel('Planning goal').inputValue(), 'resilient');
  await comparison.getByLabel('Planning goal').selectOption('coverage');
  await comparison.getByText('Check skill-plan stability', { exact: true }).click();
  await comparison.getByLabel('Skill to vary').selectOption('SQL');
  await comparison.getByText(/Nearest whole-hour estimate with a different recommendation/).waitFor();
  await comparison.getByRole('button', { name: 'Use 21h for SQL' }).click();
  assert.equal(await comparison.getByLabel('SQL learning hours').inputValue(), '21');
  await comparison.getByLabel('SQL learning hours').fill('20');
  await comparison.getByLabel('SQL learning hours').blur();
  await comparison.getByText('Stress-test learning estimates', { exact: true }).click();
  await comparison.getByLabel('SQL upper learning hours').fill('60');
  await comparison.getByRole('button', { name: 'Recalculate bounds' }).click();
  const risk = comparison.locator('details').filter({ hasText: 'Stress-test learning estimates' }).first();
  assert.match(await risk.innerText(), /over budget/);
  await risk.getByText('Inspect listing changes').click();
  assert.match(await risk.innerText(), /Gained · 2/);
  assert.match(await risk.innerText(), /Lost · 3/);
  await comparison.getByRole('button', { name: 'Use upper-estimate plan' }).click();
  assert.match(await risk.innerText(), /within budget/);
  await comparison.reload({ waitUntil: 'networkidle' });
  await comparison.getByText('Stress-test learning estimates', { exact: true }).click();
  assert.equal(await comparison.getByLabel('SQL upper learning hours').inputValue(), '60');
  await comparison.close();
  console.log('Decision dashboard budget, filters, uncertainty, save, resume and mobile flows passed.');
} finally { await browser.close(); }
