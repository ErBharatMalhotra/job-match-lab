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
const common = { title: 'Software Engineer', company: 'Example', location: 'India',
  skills: ['Python'], skillEvidence: { Python: 'required' }, field: 'Technology',
  feedState: 'seen', lastSeenAt: now, lastCheckedAt: now };
const jobs = [
  { ...common, id: 'a', source: 'A', url: 'https://example.com/a' },
  { ...common, id: 'b', source: 'B', url: 'https://example.com/b', title: 'Software Engineer (Remote)' }
];
try {
  const page = await browser.newPage();
  await setReferenceTime(page);
  await page.route('**/assets/jobs-*.json', route => route.fulfill({
    json: { generatedAt: now, jobs, sourceStatus: [] }
  }));
  await page.goto(process.env.APP_URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await page.locator('.job-row').first().waitFor();
  assert.equal(await page.locator('.job-row').count(), 1);
  await page.getByLabel('Source filter').selectOption('B');
  assert.equal(await page.locator('.job-row').count(), 1);
  await page.getByRole('heading', { name: 'Other sources for this role' }).waitFor();
  assert.equal(await page.locator('.detail-actions a[href="https://example.com/b"]').count(), 1);
  assert.equal(await page.locator('.source-note a[href="https://example.com/b"]').count(), 1);
  assert.equal(await page.locator('.detail-section a[href="https://example.com/a"]').count(), 1);
  assert.equal(await page.locator('.detail-section a[href="https://example.com/b"]').count(), 0);
  await page.getByRole('button', { name: 'Save application' }).click();
  const storedSelection = await page.evaluate(() => JSON.parse(localStorage.getItem('jml-saved') || '{}').a?.job);
  assert.equal(storedSelection?.id, 'a');
  assert.equal(storedSelection?.source, 'B');
  assert.equal(storedSelection?.url, 'https://example.com/b');
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  assert.equal(await page.locator('.mini-job').count(), 1);
  await page.getByRole('button', { name: 'Open application kit for Software Engineer' }).click();
  assert.equal(await page.getByRole('link', { name: 'View original listing' }).getAttribute('href'),
    'https://example.com/b');
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  await page.evaluate(job => localStorage.setItem('jml-saved', JSON.stringify({
    [job.id]: { status: 'Applied', job }
  })), jobs[1]);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByRole('button', { name: 'Unsave application' }).waitFor();
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  assert.equal(await page.locator('.mini-job').count(), 1);
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByRole('button', { name: 'Unsave application' }).click();
  await page.getByRole('button', { name: 'Save application' }).waitFor();
  console.log('Grouped listing, alternate source filter, original link and saved application passed.');
} finally {
  await browser.close();
}
