import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import axe from 'axe-core';
import { setReferenceTime } from './browser-test-clock.mjs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = process.env.TEST_REFERENCE_TIME || new Date().toISOString();
const job = { id: 'test-activity', title: 'Data Analyst', company: 'Example', field: 'Data',
  source: 'Test', url: 'https://example.com/job', location: 'India', skills: ['SQL'],
  feedState: 'seen', lastSeenAt: now, skillEvidence: { SQL: 'required' } };
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  const errors = [], externalRequests = [];
  const origin = new URL(process.env.APP_URL || 'http://127.0.0.1:4173/').origin;
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (new URL(request.url()).origin !== origin || request.method() !== 'GET') externalRequests.push(request.url());
  });
  await setReferenceTime(page);
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: { generatedAt: now, jobs: [job], sourceStatus: [] } }));
  const url = new URL(process.env.APP_URL || 'http://127.0.0.1:4173/');
  url.searchParams.set('activity-check', String(Date.now()));
  url.hash = 'discover';
  await page.goto(url.href, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Open application kit' }).click();
  await page.getByLabel('Follow-up date').fill('2000-01-01');
  await page.getByLabel('Next action').fill('Check application');
  await page.getByLabel('Contact name').fill('Test Contact');
  await page.getByLabel('Contact email').fill('test@example.com');
  await page.getByRole('button', { name: 'Save details' }).click();
  await page.getByLabel('Activity note').fill('Interview arranged');
  await page.getByRole('button', { name: 'Add note' }).click();
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  await page.getByLabel('Status for Data Analyst').selectOption('Applied');
  await page.getByRole('button', { name:'Open application kit for Data Analyst' }).click();
  await page.getByText(/This listing is already marked as applied or later/).waitFor();
  await page.getByRole('button', { name:'Applications', exact:true }).click();
  await page.getByLabel('Status for Data Analyst').selectOption('Interview');
  await page.getByRole('button', { name: /Follow-ups due · 1/ }).click();
  await page.getByText('Activity and follow-up', { exact:true }).click();
  await page.getByText('Status · Interview', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('Contact email').inputValue(), 'test@example.com');
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByText('Activity and follow-up', { exact:true }).click();
  await page.getByText('Interview arranged', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Remove note' }).click();
  assert.equal(await page.getByText('Interview arranged', { exact: true }).count(), 0);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
  })).violations.map(v => v.id));
  assert.deepEqual(violations, []);
  assert.deepEqual(errors, []);
  assert.deepEqual(externalRequests, []);
  console.log('Application activity, follow-up filter, persistence, mobile and accessibility passed.');
} finally { await browser.close(); }
