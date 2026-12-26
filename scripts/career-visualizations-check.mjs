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
const make = (id, location, skills, title = 'Software Engineer') => ({
  id, title, company: 'Example', source: 'Test', url: 'https://example.com/' + id, location, skills,
  skillEvidence: Object.fromEntries(skills.map(s => [s, 'required'])), feedState: 'seen', lastSeenAt: now
});
const jobs = [make('a', 'India', ['SQL']), make('b', 'India', ['SQL', 'Python']),
  make('c', 'United States', ['React']), make('d', 'India', [], 'Marketing Manager')];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [], unexpected = [];
  const base = process.env.APP_URL || 'http://127.0.0.1:4173/';
  const origin = new URL(base).origin;
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (new URL(r.url()).origin !== origin || r.method() !== 'GET') unexpected.push(r.url()); });
  await setReferenceTime(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('jml-profile')) localStorage.setItem('jml-profile', JSON.stringify({
      name: 'Test', country: 'India', skills: ['SQL'], bullets: [], isSample: false
    }));
  });
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: { generatedAt: now, jobs, sourceStatus: [] } }));
  await page.goto((base).replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Job globe · 3D' }).click();
  await page.getByRole('heading', { name: 'Job globe' }).waitFor();
  await page.getByLabel('Explore data').first().selectOption('United States');
  await page.getByRole('button', { name: 'Filter to country' }).click();
  assert.equal(await page.getByLabel('Location filter').inputValue(), 'United States');
  await page.getByRole('button', { name: 'Rotate right' }).click();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await page.getByRole('button', { name: 'Reset 3D view' }).click();
  await page.getByRole('button', { name: 'Job globe · 3D' }).click();
  await page.getByLabel('Location filter').selectOption('all');
  await page.getByRole('button', { name: 'Career terrain · 3D' }).click();
  await page.getByRole('heading', { name: 'Career terrain' }).waitFor();
  await page.getByLabel('Explore data').selectOption('Marketing & Content');
  await page.getByRole('button', { name: 'Filter to field' }).click();
  assert.equal(await page.getByLabel('Field filter').inputValue(), 'Marketing & Content');
  await page.getByRole('button', { name: 'Skill simulator', exact: true }).click();
  await page.getByRole('button', { name: 'Skill galaxy · 3D' }).click();
  await page.getByRole('heading', { name: 'Skill galaxy' }).waitFor();
  await page.getByLabel('Explore data').selectOption('Python');
  await page.getByRole('button', { name: 'Add to scenario' }).click();
  await page.getByRole('button', { name: 'Remove from scenario' }).waitFor();
  await page.getByRole('button', { name: 'Remove from scenario' }).click();
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  await page.getByRole('button', { name: 'Application board · 3D' }).click();
  await page.getByRole('heading', { name: 'Application board' }).waitFor();
  await page.getByLabel('Explore data').selectOption('Interview');
  await page.getByRole('button', { name: 'Filter applications' }).click();
  assert.equal(await page.getByLabel('Application status').inputValue(), 'Interview');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
  })).violations.map(v => v.id));
  assert.deepEqual(violations, []);
  assert.deepEqual(errors, []);
  assert.deepEqual(unexpected, []);
  console.log('Four 3D views, filters, scenario actions, mobile, accessibility and privacy passed.');
} finally { await browser.close(); }
