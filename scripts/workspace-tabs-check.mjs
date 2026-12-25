import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
try {
  const context = await browser.newContext();
  const a = await context.newPage(), b = await context.newPage();
  const url = process.env.APP_URL || 'http://127.0.0.1:4173/';
  await a.goto(url, { waitUntil:'networkidle' });
  await b.goto(url, { waitUntil:'networkidle' });
  const edit = async (page, name) => {
    await page.locator('.profile-button').click();
    const dialog = page.getByRole('dialog', { name:'Edit your profile' });
    await dialog.getByLabel('Display name').fill(name);
    const country = dialog.getByLabel('Country', { exact:true });
    if (!await country.inputValue()) await country.selectOption('India');
    await dialog.getByRole('button', { name:'Save profile' }).click();
  };
  await edit(a, 'First tab');
  await b.getByRole('alert').filter({ hasText:'Another tab changed this workspace' }).waitFor();
  await edit(b, 'Second tab');
  const stored = await a.evaluate(() => JSON.parse(localStorage.getItem('jml-profile')).name);
  assert.equal(stored, 'First tab');
  await b.getByRole('button', { name:'Open backup options' }).click();
  await b.getByRole('button', { name:'Download workspace backup' }).waitFor();
  await b.getByRole('button', { name:'Close account' }).click();
  b.once('dialog', dialog => dialog.accept());
  await b.getByRole('button', { name:'Reload saved workspace' }).click();
  await b.getByRole('button', { name:/First tab/ }).waitFor();
  assert.equal(await b.getByRole('alert').filter({ hasText:'Another tab changed this workspace' }).count(), 0);
  console.log('Cross-tab conflict detection, backup access and explicit reload passed.');
} finally { await browser.close(); }
