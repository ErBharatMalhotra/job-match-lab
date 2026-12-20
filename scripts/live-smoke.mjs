import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const url = process.env.APP_URL || 'https://job-match-lab.pages.dev/';
const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
try {
  const page = await browser.newPage();
  const errors = [], failed = [];
  const origin = new URL(url).origin;
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.url().startsWith(origin) && response.status() >= 400) failed.push(`${response.status()} ${new URL(response.url()).pathname}`); });
  page.on('requestfailed', request => { if (request.url().startsWith(origin)) failed.push(request.failure()?.errorText || 'Request failed'); });
  const response = await page.goto(url.replace(/#.*$/, '') + '#decision', { waitUntil: 'networkidle' });
  assert.equal(response.status(), 200);
  await page.getByRole('button', { name: 'Analyze budget trade-offs' }).click();
  await page.getByRole('heading', { name: '10h budget' }).waitFor();
  await page.getByText('Inspect changes').first().click();
  assert.equal(await page.locator('.frontier-row details[open]').count(), 1);
  assert.deepEqual(errors, []);
  assert.deepEqual(failed, []);
  console.log(JSON.stringify({ checkedAt: new Date().toISOString(), url: origin, status: response.status(),
    title: await page.title(), script: await page.locator('script[type=module]').getAttribute('src'),
    budgetRows: await page.locator('.frontier-row').count(), errors, failed }, null, 2));
} finally { await browser.close(); }
