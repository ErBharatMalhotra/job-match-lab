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
const make = id => ({ id, title: 'Data Engineer ' + id, company: 'Example', field: 'Technology',
  source: 'Test', url: 'https://example.com/' + id, location: 'India', skills: ['SQL'],
  feedState: 'seen', lastSeenAt: now, skillEvidence: { SQL: 'required' } });
let jobs = [make('a')];
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  await setReferenceTime(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('jml-profile')) localStorage.setItem('jml-profile', JSON.stringify({
      name: 'Asha', country: 'India', skills: ['SQL'], bullets: ['Built 3 reports.'], isSample: false
    }));
  });
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: { generatedAt: now, jobs, sourceStatus: [] } }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await page.locator('.job-row').first().waitFor();
  await page.getByRole('button', { name: 'Open application kit' }).click();
  await page.getByRole('heading', { name: 'Application kit' }).waitFor();
  await page.getByRole('button', { name: 'Start draft' }).click();
  assert.match(await page.getByLabel('Cover letter draft').inputValue(), /Built 3 reports/);
  await page.getByLabel('Cover letter draft').fill('My reviewed letter');
  await page.getByLabel('Message type').selectOption('Follow-up');
  await page.getByRole('button', { name: 'Start draft' }).click();
  assert.match(await page.getByLabel('Follow-up draft').inputValue(), /Data Engineer a/);
  await page.getByLabel('Message type').selectOption('Cover letter');
  assert.equal(await page.getByLabel('Cover letter draft').inputValue(), 'My reviewed letter');
  await page.getByLabel('Verify the original listing and eligibility').check();
  await page.getByLabel('Local interview time').fill('2026-12-25T10:00');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export calendar event' }).click();
  assert.equal((await download).suggestedFilename(), 'interview.ics');
  await page.getByLabel(/How have you used SQL/).fill('I built a report.');
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.getByLabel('Cover letter draft').inputValue(), 'My reviewed letter');
  assert.ok(await page.getByLabel('Verify the original listing and eligibility').isChecked());
  assert.equal(await page.getByLabel(/How have you used SQL/).inputValue(), 'I built a report.');
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  await page.getByLabel('Application status').selectOption('Interview');
  await page.getByText('No applications match these filters.').waitFor();
  await page.getByLabel('Application status').selectOption('All');
  await page.getByLabel('Status for Data Engineer a').selectOption('Interview');
  await page.getByRole('button', { name: 'Open Prepare interview for Data Engineer a at Example' }).click();
  await page.getByRole('heading', { name: 'Application kit' }).waitFor();
  await page.getByRole('button', { name: 'Applications', exact:true }).click();
  await page.getByText('Activity and follow-up', { exact: true }).click();
  await page.getByLabel('Follow-up date').fill('2000-01-01');
  await page.getByRole('textbox', { name: 'Next action', exact:true }).fill('Review interview notes');
  await page.getByRole('button', { name: 'Save details' }).click();
  await page.getByLabel('Activity note').fill('Unsaved interview note');
  await page.getByLabel('Application status').selectOption('Closed');
  await page.getByLabel('Application status').selectOption('All');
  assert.equal(await page.getByLabel('Activity note').inputValue(), 'Unsaved interview note');
  await page.getByRole('button', { name: 'Open Follow-up overdue for Data Engineer a at Example' }).click();
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Activity and follow-up');
  assert.ok(await page.getByLabel('Follow-up date').isVisible());
  await page.getByLabel('Search applications').fill('Example');
  await page.getByRole('button', { name: 'Open application kit for Data Engineer a' }).click();
  assert.equal(await page.getByLabel('Cover letter draft').inputValue(), 'My reviewed letter');
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByLabel('Search title, company or skill').fill('Data Engineer');
  await page.getByLabel('Location filter').selectOption('India');
  await page.getByRole('button', { name: 'Save search' }).click();
  await page.getByText(/Search saved/).waitFor();
  await page.getByRole('button', { name: 'Saved searches', exact: true }).click();
  await page.getByText('No new matches in the current index.').waitFor();
  jobs = [make('a'), make('b')];
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByText('Data Engineer b', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Mark all seen' }).click();
  await page.getByText('No new matches in the current index.').waitFor();
  await page.getByRole('button', { name: 'Open search' }).click();
  assert.equal(await page.getByLabel('Search title, company or skill').inputValue(), 'Data Engineer');
  assert.equal(await page.getByLabel('Location filter').inputValue(), 'India');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Application kit', exact: true }).click();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  console.log('Application kit, calendar, persistence, saved search alerts and mobile passed.');
} finally { await browser.close(); }
