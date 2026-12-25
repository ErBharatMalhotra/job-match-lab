import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const base = process.env.APP_URL || 'http://127.0.0.1:4173/';
try {
  const fixture = await browser.newPage();
  await fixture.setContent(`<html><body style="margin:32px;font:16px Arial;display:grid;grid-template-columns:190px 1fr;gap:28px">
    <aside><h3>Contact</h3><p>example@example.com</p><h3>Top Skills</h3><p>React</p><p>Python</p><p>SQL</p><h3>Languages</h3><p>English</p></aside>
    <main><h1>Asha Sharma</h1><p>Senior Software Engineer</p><p>Bengaluru, India</p><h2>Summary</h2><p>Experienced engineer.</p>
    <h2>Experience</h2><p>Software Engineer</p><p>Example Systems</p><p>2021 - 2024</p><p>Built React dashboards and Python APIs.</p>
    <h2>Education</h2><p>Example University</p><p>Computer Science</p></main></body></html>`);
  const pdf = await fixture.pdf();
  await fixture.close();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [], external = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.protocol !== 'blob:' && url.origin !== new URL(base).origin) external.push(url.origin);
  });
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Resume studio', exact: true }).click();
  const importStatus = page.locator('.resume-import-panel').getByRole('status');
  await importStatus.waitFor({ state: 'attached' });
  const statusNode = await importStatus.elementHandle();
  assert.equal(await importStatus.getAttribute('aria-atomic'), 'true');
  await page.getByLabel('Import resume locally').setInputFiles({
    name: 'synthetic-linkedin-export.pdf', mimeType: 'application/pdf', buffer: pdf
  });
  await page.getByText(/Imported locally/).waitFor();
  assert.match(await importStatus.innerText(), /Imported locally/);
  assert.ok(await statusNode.evaluate(el => el.isConnected), 'Status region stays mounted during import');
  const review = page.getByRole('region', { name: 'Review imported profile' });
  assert.equal(await review.getByLabel('Detected name').inputValue(), 'Asha Sharma');
  assert.match(await review.getByLabel('Detected education').inputValue(), /Computer Science/);
  assert.match(await review.getByLabel('Detected experience').inputValue(), /React dashboards/);
  await review.getByRole('button', { name: 'Apply imported profile' }).click();
  assert.equal(await page.getByRole('textbox', { name: 'Name', exact: true }).inputValue(), 'Asha Sharma');
  assert.equal(await page.getByRole('textbox', { name: 'Professional headline' }).inputValue(), 'Senior Software Engineer');
  assert.match(await page.getByRole('textbox', { name: 'Education', exact: true }).inputValue(), /Computer Science/);
  assert.match(await page.getByLabel('Confirmed experience, one bullet per line').inputValue(), /React dashboards/);
  assert.match(await page.locator('.paper').innerText(), /React/);
  await page.locator('.profile-button').click();
  const dialog = page.getByRole('dialog', { name: 'Edit your profile' });
  await dialog.getByLabel('Import resume locally').setInputFiles({
    name: 'resume.txt', mimeType: 'text/plain',
    buffer: Buffer.from('Jordan Lee\nData Analyst\nSkills\nSQL, Excel\nExperience\nBuilt SQL reports for sales.\nEducation\nExample University')
  });
  await dialog.getByText(/Imported locally/).waitFor();
  await dialog.getByRole('button', { name: 'Apply imported profile' }).click();
  await dialog.getByText('Import added to this draft.', { exact:false }).waitFor();
  assert.doesNotMatch(await page.locator('.profile-button').innerText(), /Jordan Lee/);
  await dialog.getByRole('button', { name: 'Save profile' }).click();
  await dialog.waitFor({ state:'hidden' });
  assert.match(await page.locator('.profile-button').innerText(), /Jordan Lee/);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log('Synthetic two-column LinkedIn-style PDF populated the local profile.');
} finally { await browser.close(); }
