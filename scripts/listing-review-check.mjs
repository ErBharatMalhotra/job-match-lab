import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import axe from 'axe-core';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = new Date().toISOString();
const job = { id: 'review-fixture', title: 'Example analyst', company: 'Example',
  url: 'https://example.com/job', location: 'India', source: 'Fixture', field: 'Finance',
  feedState: 'seen', lastSeenAt: now, descriptionHash: 'v1',
  skills: ['SQL', 'Excel'], skillEvidence: { SQL: 'required', Excel: 'preferred' } };
try {
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Example', country: 'India', skills: ['Python'], bullets: [], isSample: true
  })));
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: {
    generatedAt: now, sourceStatus: [], jobs: [job]
  } }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Example analyst' }).waitFor();
  const review = page.getByRole('region', { name: 'Review skill signals' });
  const collapsedToggle = review.getByRole('button', { name: 'Review or correct signals' });
  assert.equal(await collapsedToggle.getAttribute('aria-expanded'), 'false');
  const collapsedPanelId = await collapsedToggle.getAttribute('aria-controls');
  assert.ok(collapsedPanelId);
  assert.equal(await page.locator(`#${collapsedPanelId}`).isVisible(), false);
  await collapsedToggle.click();
  const reviewToggle = review.getByRole('button', { name: 'Close signal review' });
  assert.equal(await reviewToggle.getAttribute('aria-expanded'), 'true');
  const controlsId = await reviewToggle.getAttribute('aria-controls');
  assert.ok(controlsId);
  assert.equal(await page.locator(`#${controlsId}`).isVisible(), true);
  await page.addScriptTag({ content: axe.source });
  const audit = async selector => page.evaluate(async selector =>
    (await window.axe.run(document.querySelector(selector))).violations.map(v => v.id), selector);
  assert.deepEqual(await audit('[aria-label="Review skill signals"]'), []);
  await review.getByLabel(/SQL · source required/).selectOption('exclude');
  await review.getByRole('status').filter({ hasText: 'SQL marked excluded from local comparisons.' }).waitFor();
  await review.getByLabel(/SQL · source required/).selectOption('');
  await review.getByRole('status').filter({ hasText: 'SQL now uses its original source signal.' }).waitFor();
  await review.getByLabel(/SQL · source required/).selectOption('exclude');
  await review.getByLabel('Add a skill found on the original listing').selectOption('Python');
  await review.getByRole('button', { name: 'Add as my mention' }).click();
  await review.getByRole('status').filter({ hasText: 'Added Python as a local mention.' }).waitFor();
  await review.getByLabel(/Python · source not detected/).selectOption('required');
  await review.getByRole('status').filter({ hasText: 'Python marked required in local comparisons.' }).waitFor();
  await page.getByText('Python · required · my review', { exact: true }).waitFor();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('jml-listing-reviews') || '{}')['review-fixture']?.labels.Python === 'required');
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByText('Python · required · my review', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Compare apply and learn' }).click();
  await page.getByRole('heading', { name: /Apply now/, level: 2 }).waitFor();
  await page.getByText('Example analyst', { exact: true }).first().waitFor();
  const impact = page.getByRole('region', { name: 'Effect of your listing reviews' });
  await page.addScriptTag({ content: axe.source });
  assert.deepEqual(await audit('[aria-labelledby="review-impact-title"]'), []);
  await impact.getByText(/Source only · 0 of 1/).waitFor();
  await impact.getByText(/With local reviews · 1 of 1/).waitFor();
  await impact.getByText('Inspect 1 coverage change', { exact: true }).click();
  await impact.getByText(/Local review · covered · Python/).waitFor();
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover');
  await page.getByRole('button', { name: 'Review or correct signals' }).click();
  job.descriptionHash = 'v2';
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Review or correct signals' }).click();
  await page.getByText('The listing changed. Previous corrections are inactive until reviewed again.').waitFor();
  await page.getByText('SQL · required · source cue', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Remove my corrections' }).click();
  await page.getByRole('status').filter({ hasText: 'Removed local corrections. Original source signals are active again.' }).waitFor();
  await page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('jml-listing-reviews') || '{}')).length === 0);
  console.log('Listing corrections, persistence, planner propagation, stale review and reset passed.');
} finally { await browser.close(); }
