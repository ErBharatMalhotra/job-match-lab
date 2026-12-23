import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import axe from 'axe-core';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
try {
  const page = await browser.newPage({ acceptDownloads: true });
  await page.goto(process.env.APP_URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Sign in / Account' }).click();
  const dialog = page.getByRole('dialog', { name: 'Sign in to Job Match Lab' });
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => (await window.axe.run(
    document.querySelector('.workspace-backup')
  )).violations.map(v => v.id));
  assert.deepEqual(violations, []);
  const downloading = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download workspace backup' }).click();
  const download = await downloading;
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
  assert.equal(backup.version, 1);
  assert.equal(Object.keys(backup.data).length, 9);
  const input = dialog.getByLabel('Choose backup to review');
  await input.setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{') });
  await dialog.getByRole('status').filter({ hasText: 'valid JSON' }).waitFor();
  backup.data['jml-profile'].name = 'Restored Example';
  const file = { name: 'workspace.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) };
  await input.setInputFiles(file);
  await dialog.getByText(/Backup contains/).waitFor();
  await dialog.getByRole('button', { name: 'Cancel restore' }).click();
  assert.equal(await dialog.getByRole('button', { name: 'Replace workspace with this backup' }).count(), 0);
  await input.setInputFiles(file);
  const reloaded = page.waitForEvent('load');
  await dialog.getByRole('button', { name: 'Replace workspace with this backup' }).click();
  await reloaded;
  await page.getByRole('button', { name: /Restored Example/ }).waitFor();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('jml-profile')).name), 'Restored Example');
  console.log('Private backup download, validation, preview, cancellation and restore passed.');
} finally { await browser.close(); }
