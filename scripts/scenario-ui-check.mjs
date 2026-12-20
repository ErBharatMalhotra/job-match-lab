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
const make = (id, location, skills) => ({ id, title: 'Data Analyst ' + id, company: 'Example',
  field: 'Technology', source: 'Test', url: 'https://example.com/' + id, location, skills,
  skillEvidence: Object.fromEntries(skills.map(s => [s, 'required'])), feedState: 'seen', lastSeenAt: now });
const jobs = [make('a', 'India', ['SQL']), make('b', 'India', ['SQL', 'Python']), make('c', 'United States', ['SQL'])];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await setReferenceTime(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('jml-profile')) localStorage.setItem('jml-profile', JSON.stringify({
      name: 'Asha', country: 'India', skills: ['SQL'], bullets: [], isSample: false
    }));
  });
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: { generatedAt: now, jobs, sourceStatus: [] } }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/') + '#decision', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Jump to scenarios' }).click();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'scenario-title');
  await page.getByRole('button', { name: 'Jump to skill evidence' }).click();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'skill-evidence-title');
  await page.getByRole('button', { name: 'Analyze budget trade-offs' }).click();
  await page.getByRole('heading', { name: '10h budget' }).waitFor();
  assert.ok(await page.locator('.frontier-row').count() >= 5);
  await page.locator('.frontier-row').nth(1).getByText('Inspect changes').click();
  await page.getByRole('button', { name: 'Hide budget analysis' }).click();
  await page.getByLabel('Scenario 2 hours').fill('20');
  await page.getByLabel('Scenario 3 country').selectOption('United States');
  await page.getByRole('button', { name: 'Compare scenarios' }).click();
  await page.getByRole('heading', { name: 'Scenario 2 results' }).waitFor();
  const second = page.locator('.scenario-result').nth(1);
  assert.match(await second.innerText(), /Python/);
  await second.getByText('Inspect source listings').click();
  await second.getByRole('link', { name: 'Data Analyst b · Example' }).waitFor();
  await page.getByLabel('Scenario 2 hours').fill('30');
  await page.getByText('Inputs changed. Compare again to update the results below.').waitFor();
  await page.getByRole('button', { name: 'Compare scenarios' }).click();
  await page.getByLabel('Evidence skill').selectOption('Python');
  await page.getByLabel('Example of using this skill').fill('Built a Python reporting script.');
  assert.ok(await page.getByRole('button', { name: 'Save evidence and confirm skill' }).isDisabled());
  await page.getByLabel('I have used this skill and this example is accurate.').check();
  await page.getByRole('button', { name: 'Save evidence and confirm skill' }).click();
  await page.getByRole('status').filter({ hasText: 'Evidence saved and skill confirmed.' }).waitFor();
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.getByLabel('Scenario 2 hours').inputValue(), '30');
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('jml-profile')));
  assert.ok(profile.skills.includes('Python'));
  assert.equal(profile.skillProofs.Python.note, 'Built a Python reporting script.');
  await page.getByRole('button', { name: 'Remove evidence for Python' }).click();
  assert.ok((await page.evaluate(() => JSON.parse(localStorage.getItem('jml-profile')))).skills.includes('Python'));
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  console.log('Scenario comparison, source inspection, evidence attestation, persistence and mobile passed.');
} finally { await browser.close(); }
