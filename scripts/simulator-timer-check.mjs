import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const base = (process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '');
const now = new Date(process.env.TEST_REFERENCE_TIME || '2026-12-23T14:19:47.211Z');
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.clock.install({ time: now });
  await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Timer regression', country: 'India', skills: ['React'], bullets: [], isSample: true
  })));
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: {
    generatedAt: now.toISOString(), sourceStatus: [], jobs: [{
      id: 'timer-regression', title: 'Example engineer', company: 'Example company',
      source: 'Fixture', url: 'https://example.com/jobs/timer', location: 'India',
      field: 'Technology', feedState: 'seen', lastSeenAt: now.toISOString(),
      skills: ['React', 'SQL', 'Python'],
      skillEvidence: { React: 'required', SQL: 'required', Python: 'required' }
    }]
  } }));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + '#simulator', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '+ SQL', exact: true }).click();
  assert.equal(await page.getByRole('button', { name: '✓ SQL', exact: true }).getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Find best combination' }).click();
  const plan = page.getByRole('status').filter({ hasText: 'estimated hours' });
  await plan.waitFor();
  const before = await plan.textContent();
  await page.clock.runFor(60_000);
  assert.equal(await page.getByRole('button', { name: '✓ SQL', exact: true }).getAttribute('aria-pressed'), 'true');
  assert.equal(await plan.textContent(), before);
  assert.deepEqual(errors, []);
  console.log('Selected hypothetical skill and generated plan survive a one-minute data clock refresh.');
} finally {
  await browser.close();
}
