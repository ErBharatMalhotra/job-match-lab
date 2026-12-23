import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import axe from 'axe-core';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const base = process.env.APP_URL || 'http://127.0.0.1:4173/';
const now = process.env.TEST_REFERENCE_TIME || new Date().toISOString();
const jobs = ['SQL', 'Python'].map((skill, i) => ({
  id: String(i), title: 'Example ' + skill, company: 'Example', source: 'Test',
  url: 'https://example.com/' + i, location: 'India', field: 'Technology',
  skills: [skill], skillEvidence: { [skill]: 'required' }, feedState: 'seen', lastSeenAt: now
}));
async function setup(mode = 'normal') {
  const page = await browser.newPage();
  await page.addInitScript(({ mode }) => {
    localStorage.setItem('jml-profile', JSON.stringify({ name: 'Example', country: 'India', skills: [], bullets: [], isSample: false }));
    if (mode !== 'normal') window.Worker = class {
      postMessage() { if (mode === 'fail') queueMicrotask(() => this.onerror?.()); }
      terminate() {}
    };
  }, { mode });
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: { generatedAt: now, jobs, sourceStatus: [] } }));
  await page.goto(base.replace(/#.*$/, '') + '#decision', { waitUntil: 'networkidle' });
  return page;
}
try {
  const page = await setup();
  const region = page.getByRole('region', { name: 'Search beyond the top 16 skills' });
  const start = region.getByRole('button', { name: 'Run broader search' });
  await start.focus();
  await page.keyboard.press('Enter');
  await region.getByRole('status').getByText(/additional listings in/).waitFor();
  await region.getByText('Inspect covered listings').click();
  assert.equal(await region.getByRole('link').count(), 2);
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => (await window.axe.run(
    document.querySelector('[aria-labelledby="refine-title"]')
  )).violations.map(v => v.id));
  assert.deepEqual(violations, []);
  await page.getByLabel('Learning hours', { exact: true }).fill('0');
  assert.equal(await region.getByRole('link').count(), 0, 'Changed settings clear old results');
  await page.close();
  const hanging = await setup('hang');
  const button = hanging.getByRole('button', { name: 'Run broader search' });
  await button.click();
  await hanging.getByRole('button', { name: 'Cancel search' }).click();
  await hanging.waitForFunction(el => document.activeElement === el, await button.elementHandle());
  await hanging.close();
  const failed = await setup('fail');
  await failed.getByRole('button', { name: 'Run broader search' }).click();
  await failed.getByRole('status').filter({ hasText: 'Your original plan is unchanged.' }).waitFor();
  assert.ok(await failed.getByRole('button', { name: 'Run broader search' }).isEnabled());
  await failed.close();
  console.log('Broader search, source links, stale-result reset and keyboard cancellation passed.');
} finally { await browser.close(); }
