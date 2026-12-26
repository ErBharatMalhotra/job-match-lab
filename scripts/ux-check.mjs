import { setReferenceTime } from './browser-test-clock.mjs';
import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const url = process.env.APP_URL || 'http://127.0.0.1:5173/';
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await setReferenceTime(page);
  await page.goto((url).replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await page.locator('.job-row').first().waitFor();
  await page.getByRole('button', { name:'Set country and skills' }).click();
  const setup = page.getByRole('dialog', { name:'Edit your profile' });
  await setup.waitFor();
  await setup.getByLabel('Import resume locally').setInputFiles({ name:'sample.txt', mimeType:'text/plain',
    buffer:Buffer.from('Jordan Lee\nData Analyst\nIndia\nSkills\nSQL, Excel\nExperience\nBuilt SQL reports for sales.') });
  await setup.getByRole('button', { name:'Apply imported profile' }).click();
  await setup.getByText('Import added to this draft.', { exact:false }).waitFor();
  assert.equal(await setup.getByLabel('Country', { exact:true }).inputValue(), 'India');
  await setup.getByRole('button', { name:'Cancel', exact:true }).click();
  await setup.waitFor({ state:'hidden' });
  await page.getByRole('button', { name:'Set country and skills' }).click();
  assert.equal(await setup.getByLabel('Country', { exact:true }).inputValue(), '');
  await page.keyboard.press('Escape');
  await page.getByRole('dialog', { name:'Edit your profile' }).waitFor({ state:'hidden' });
  await page.getByText('Explore startup job boards externally').click();
  assert.equal(await page.getByRole('link', { name:/Wellfound/ }).getAttribute('href'), 'https://wellfound.com/jobs');
  assert.equal(await page.getByRole('link', { name:/Y Combinator/ }).getAttribute('href'), 'https://www.ycombinator.com/jobs');
  await page.getByText('Explore startup job boards externally').click();

  await page.getByLabel('Field filter').selectOption('Finance & Accounting');
  await page.locator('.job-row').first().waitFor();
  assert.match(await page.locator('.job-row').first().innerText(), /Finance & Accounting/);
  await page.getByLabel('Field filter').selectOption('Healthcare');
  await page.locator('.job-row').first().waitFor();
  assert.match(await page.locator('.job-row').first().innerText(), /Healthcare/);
  await page.getByLabel('Field filter').selectOption('all');

  await page.locator('.profile-button').click();
  const dialog = page.getByRole('dialog', { name: 'Edit your profile' });
  await dialog.waitFor();
  await dialog.getByLabel('Filter confirmed skills').fill('Accounting');
  await dialog.getByRole('button', { name: 'Accounting', exact: true }).waitFor();
  await dialog.getByLabel('Filter confirmed skills').fill('');
  await dialog.getByLabel('Country', { exact:true }).selectOption('India');
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'INPUT');
  await dialog.getByRole('button', { name: 'Save profile' }).focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });

  const importPage = await browser.newPage();
  await setReferenceTime(importPage);
  await importPage.goto((url).replace(/#.*$/, '') + '#discover', { waitUntil:'networkidle' });
  await importPage.getByRole('button', { name:'Set country and skills' }).click();
  const importDialog = importPage.getByRole('dialog', { name:'Edit your profile' });
  await importDialog.getByLabel('Import resume locally').setInputFiles({ name:'sample.txt', mimeType:'text/plain',
    buffer:Buffer.from('Jordan Lee\nData Analyst\nIndia\nSkills\nSQL, Excel\nExperience\nBuilt SQL reports for sales.') });
  await importDialog.getByRole('button', { name:'Apply imported profile' }).click();
  await importDialog.getByRole('button', { name:'Save profile' }).click();
  await importDialog.waitFor({ state:'hidden' });
  await importPage.reload({ waitUntil:'networkidle' });
  assert.equal(await importPage.getByRole('button', { name:'Set country and skills' }).count(), 0);
  await importPage.locator('.profile-button').click();
  await importDialog.getByLabel('Country', { exact:true }).selectOption('Singapore');
  await importDialog.getByRole('button', { name:'Save profile' }).click();
  await importPage.reload({ waitUntil:'networkidle' });
  await importPage.locator('.profile-button').click();
  assert.equal(await importDialog.getByLabel('Country', { exact:true }).inputValue(), 'Singapore');
  await importDialog.getByRole('button', { name:'Cancel', exact:true }).click();
  await importPage.getByLabel('Location filter').selectOption('Singapore');
  assert.equal(await importPage.getByLabel('Location filter').inputValue(), 'Singapore');
  await importPage.close();

  await page.getByRole('button', { name: 'Save application' }).click();
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  await page.getByRole('button', { name: /^Remove application for / }).first().click();
  await page.getByRole('button', { name: 'Undo' }).click();
  assert.equal(await page.locator('.mini-job').count(), 1);
  await page.getByRole('button', { name: /^Open resume studio for / }).first().click();
  const target = page.getByLabel('Target job');
  const original = await target.inputValue();
  assert.ok(original);
  await page.getByText('Review wording').first().click();
  await page.getByLabel('Edit resume bullet').first().fill('Developed a React dashboard.');
  await target.selectOption('');
  await target.selectOption(original);
  await page.getByText('Review wording').first().click();
  assert.equal(await page.getByLabel('Edit resume bullet').first().inputValue(), 'Developed a React dashboard.');
  await page.locator('input[type=file]').setInputFiles({ name: 'unsupported.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('test') });
  await page.getByText('Choose a PDF, DOCX or TXT file.').waitFor();
  await page.getByRole('button', { name: 'Skill simulator', exact: true }).click();
  await page.getByLabel('Job field').selectOption('Finance & Accounting');
  await page.getByLabel('Job field').selectOption('all');
  const basis = page.getByLabel('Coverage basis');
  assert.equal(await basis.inputValue(), 'required');
  await basis.selectOption('mentions');
  await page.getByRole('button', { name: 'Find best combination' }).click();
  await page.getByRole('status').waitFor();
  await page.getByRole('heading', { name: 'Compare learning budgets' }).waitFor();
  await page.getByRole('button', { name: 'Preview 20-hour plan' }).click();
  assert.equal(await page.getByRole('button', { name: 'Preview 20-hour plan' }).getAttribute('aria-pressed'), 'true');
  await basis.selectOption('required');
  assert.equal(await page.getByRole('status').count(), 0, 'Changing basis clears the previous plan result');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Field filter').selectOption('Healthcare');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  assert.equal(await page.getByLabel('Field filter').inputValue(), 'all');
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.locator('.job-row').first().click();
  await page.getByRole('button', { name: 'Back to results' }).waitFor();
  assert.equal(await page.locator('.results').isVisible(), false);
  await page.getByRole('button', { name: 'Back to results' }).click();
  await page.locator('.job-row').first().waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No horizontal overflow');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Open menu' }).waitFor();

  const offline = await browser.newPage();
  await setReferenceTime(offline);
  const blockIndex = async route => {
    const request = route.request();
    if (request.resourceType() === 'fetch' && /jobs.*\.json/.test(request.url())) await route.abort();
    else await route.continue();
  };
  await offline.route('**/*', blockIndex);
  await offline.goto((url).replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await offline.getByRole('button', { name: 'Retry loading' }).waitFor();
  await offline.unroute('**/*', blockIndex);
  await offline.getByRole('button', { name: 'Retry loading' }).click();
  await offline.locator('.job-row').first().waitFor();
  await offline.waitForFunction(() => new Promise(resolve => {
    const request = indexedDB.open('job-match-lab-public-index', 1);
    request.onupgradeneeded = () => { request.transaction.abort(); resolve(false); };
    request.onerror = () => resolve(false);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('snapshots')) { db.close(); resolve(false); return; }
      const tx = db.transaction('snapshots', 'readonly');
      const read = tx.objectStore('snapshots').get('latest');
      read.onsuccess = () => resolve(!!read.result);
      tx.oncomplete = () => db.close();
    };
  }));
  await offline.route('**/*', blockIndex);
  await offline.reload({ waitUntil: 'networkidle' });
  await offline.getByRole('button', { name: 'Retry loading' }).waitFor();
  await offline.locator('.job-row').first().waitFor();

  const stalePage = await browser.newPage();
  await setReferenceTime(stalePage);
  await stalePage.route('**/*', async route => {
    const request = route.request();
    if (request.resourceType() !== 'fetch' || !/jobs.*\.json/.test(request.url())) return route.continue();
    const response = await route.fetch();
    const index = await response.json();
    index.jobs.unshift({ ...index.jobs[0], id: 'test-unverified', title: 'Freshness test role',
      company: 'Test company', feedState: 'not_in_latest_feed' });
    return route.fulfill({ response, json: index });
  });
  await stalePage.goto((url).replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await stalePage.getByLabel('Search title, company or skill').fill('Freshness test role');
  assert.equal(await stalePage.locator('.job-row').count(), 0);
  await stalePage.getByLabel('Include older or unverified listings').check();
  await stalePage.locator('.job-row').first().click();
  await stalePage.locator('.detail').getByText('Not in the latest feed', { exact: true }).waitFor();
  await stalePage.getByRole('button', { name: 'Source health' }).click();
  await stalePage.getByRole('heading', { name: 'Source health' }).waitFor();

  const noStorage = await browser.newPage();
  await setReferenceTime(noStorage);
  await noStorage.addInitScript(() => {
    const original = Storage.prototype.setItem;
    window.allowTestStorage = false;
    Storage.prototype.setItem = function (...args) {
      if (!window.allowTestStorage) throw new DOMException('Storage unavailable', 'QuotaExceededError');
      return original.apply(this, args);
    };
  });
  await noStorage.goto((url).replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await noStorage.getByText(/Browser storage is unavailable or full/).waitFor();
  await noStorage.evaluate(() => { window.allowTestStorage = true; });
  await noStorage.getByRole('button', { name: 'Retry saving workspace' }).click();
  await noStorage.getByText(/Browser storage is unavailable or full/).waitFor({ state: 'hidden' });
  assert.ok(await noStorage.evaluate(() => localStorage.getItem('jml-profile')));
  console.log('UX checks passed: dialog focus, undo, resume switching, import errors, mobile details, retry, cache, freshness and storage failures.');
} finally {
  await browser.close();
}
