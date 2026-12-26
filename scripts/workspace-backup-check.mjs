import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import axe from 'axe-core';
import { createApplication } from '../src/lib/application-activity.js';
import { createPracticeAttempt } from '../src/lib/practice-engine.js';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
try {
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  const account = page.getByRole('button', { name: 'Sign in / Account' });
  await account.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Sign in to Job Match Lab' });
  await dialog.waitFor();
  await dialog.getByRole('heading', { name: 'Private workspace backup' }).waitFor();
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => (await window.axe.run(
    document.querySelector('.workspace-backup')
  )).violations.map(v => v.id));
  assert.deepEqual(violations, []);
  const downloading = page.waitForEvent('download');
  const downloadButton = dialog.getByRole('button', { name: 'Download workspace backup' });
  await downloadButton.focus();
  await page.keyboard.press('Enter');
  const download = await downloading;
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
  assert.equal(backup.version, 1);
  assert.equal(Object.keys(backup.data).length, 10);
  const input = dialog.getByLabel('Choose backup to review');
  await input.setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{') });
  await dialog.getByRole('status').filter({ hasText: 'valid JSON' }).waitFor();
  backup.data['jml-profile'].name = 'Restored Example';
  backup.data['jml-profile'].bullets = ['Built a reporting dashboard.'];
  const job = { id: 'example-restored', title: 'Example restored role', company: 'Example',
    url: 'https://example.com/job', location: 'India', source: 'Example', skills: ['SQL'] };
  backup.data['jml-saved'][job.id] = createApplication(job, 1000);
  // Older snapshots may have no extracted skills.
  delete backup.data['jml-saved'][job.id].job.skills;
  backup.data['jml-versions'].general = { sourceBullets: ['Built a reporting dashboard.'], selected: [0], overrides: {} };
  backup.data['jml-assessments'].active = createPracticeAttempt('shl', 'study', 1000, () => 0.5, 'example-attempt');
  const file = { name: 'workspace.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) };
  await input.setInputFiles(file);
  await dialog.getByText(/Backup contains/).waitFor();
  const heading = dialog.getByRole('heading', { name: 'Review workspace backup' });
  await page.waitForFunction(el => el === document.activeElement, await heading.elementHandle());
  const review = dialog.getByRole('region', { name: 'Review workspace backup' });
  await review.getByRole('button', { name: 'Cancel restore' }).focus();
  await page.keyboard.press('Enter');
  assert.ok(await input.evaluate(el => el === document.activeElement));
  await dialog.getByRole('status').filter({ hasText: 'Restore canceled.' }).waitFor();
  assert.equal(await dialog.getByRole('button', { name: 'Replace workspace with this backup' }).count(), 0);
  await input.setInputFiles(file);
  const reloaded = page.waitForEvent('load');
  await dialog.getByRole('button', { name: 'Replace workspace with this backup' }).focus();
  await page.keyboard.press('Enter');
  await reloaded;
  await page.getByRole('button', { name: /Restored Example/ }).waitFor();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('jml-profile')).name), 'Restored Example');
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  await page.getByText('Example restored role', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Resume studio', exact: true }).click();
  await page.getByLabel('Target job').selectOption(job.id);
  await page.getByText(/Target skills · No recognized skills/).waitFor();
  assert.deepEqual(errors, []);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('jml-versions')).general.selected[0]), 0);
  await page.getByRole('button', { name: 'Assessment practice', exact: true }).click();
  await page.getByText('Practice in progress', { exact: true }).waitFor();
  // Simulate a structurally valid session from a release whose question was removed.
  await page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem('jml-assessments'));
    store.bankSession = { id: 'old-bank', index: 0, answers: {}, deadline: null,
      items: [{ id: 'removed-question', order: [0, 1] }] };
    localStorage.setItem('jml-assessments', JSON.stringify(store));
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Explore question bank' }).click();
  await page.getByRole('alert').filter({ hasText: 'no longer available' }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Resume bank session' }).isDisabled(), true);
  await page.getByRole('button', { name: 'Discard session' }).click();
  await page.getByRole('button', { name: 'Confirm discard' }).click();
  await page.getByRole('button', { name: 'Start randomized mock' }).waitFor();
  console.log('Private backup round trip, keyboard review, and incompatible bank-session recovery passed.');
} finally { await browser.close(); }
