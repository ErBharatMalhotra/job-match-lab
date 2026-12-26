import { chromium } from '@playwright/test';
import axe from 'axe-core';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { setReferenceTime } from './browser-test-clock.mjs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = process.env.TEST_REFERENCE_TIME || new Date().toISOString();
const jobs = [
  { id: 'a', title: 'SQL Engineer', location: 'India', feedState: 'seen', skills: ['React', 'SQL'], skillEvidence: { React: 'required', SQL: 'required' } },
  { id: 'b', title: 'React Engineer', location: 'India', feedState: 'seen', skills: ['React'], skillEvidence: { React: 'required' } },
  { id: 'c', title: 'Remote Analyst', location: 'Remote', feedState: 'seen', skills: [], skillEvidence: {} },
  { id: 'd', title: 'Retained Analyst', location: 'India', feedState: 'source_unavailable', skills: ['SQL'], skillEvidence: { SQL: 'required' } }
].map(job => ({ ...job, company: 'Example', field: 'Technology', source: 'Test',
  sourceKey: 'test', url: 'https://example.com/' + job.id, lastSeenAt: now }));
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await setReferenceTime(page);
  await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Test profile', country: 'India', skills: ['React'], isSample: false
  })));
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: {
    generatedAt: now, jobs, sourceStatus: [{ source: 'Test', state: 'failed', error: 'HTTP 403', checkedAt: now }]
  } }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Source health/ }).click();
  await page.getByText(/Access denied by source/).waitFor();
  await page.getByRole('button', { name: /Source health/ }).click();
  await page.getByRole('button', { name: 'Apply or learn', exact: true }).click();
  await page.locator('.compact-review summary').first().focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.compact-review details[open]').count(), 1);
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
  })).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })));
  assert.deepEqual(violations, []);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByRole('button', { name: /SQL Engineer/ }).click();
  await page.getByRole('region', { name: 'Opportunity decision guide' }).getByText('Verify gaps or learn').waitFor();
  await page.getByRole('region', { name: 'Opportunity decision guide' }).getByText(/Not confirmed in your profile · SQL/).waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  console.log('Decision guide, source health, keyboard, axe and mobile checks passed.');
} finally { await browser.close(); }
