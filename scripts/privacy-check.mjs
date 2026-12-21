import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const url = process.env.APP_URL || 'http://127.0.0.1:4173/';
const marker = 'SyntheticPrivacyMarker9821';
try {
  const context = await browser.newContext();
  const requests = [];
  context.on('request', request => requests.push({ method: request.method(), url: request.url(), body: request.postData() }));
  const page = await context.newPage();
  await page.goto(url.replace(/#.*$/, '') + '#resume', { waitUntil: 'networkidle' });
  await page.getByLabel('Name', { exact: true }).fill(marker);
  await page.getByLabel('Import resume locally').setInputFiles({ name: 'sample.txt', mimeType: 'text/plain',
    buffer: Buffer.from(`Built a React dashboard ${marker}`) });
  await page.getByText(/Imported locally/).waitFor();
  await page.getByRole('button', { name: 'Update evidence' }).click();
  await page.getByText('Experience updated.').waitFor();
  await page.waitForLoadState('networkidle');
  const stored = await page.evaluate(() => localStorage.getItem('jml-profile'));
  assert.ok(stored.includes(marker));
  const origin = new URL(url).origin;
  assert.deepEqual(requests.filter(r => !r.url.startsWith(origin) || r.method !== 'GET' ||
    r.url.includes(marker) || r.body?.includes(marker)), []);
  console.log('Synthetic resume and profile stayed in browser storage. No external requests or uploads observed.');
} finally { await browser.close(); }
