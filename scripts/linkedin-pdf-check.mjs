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
  await fixture.setContent('<h1>Example Candidate</h1><p>Senior Software Engineer</p><h2>Experience</h2><h3>Software Engineer</h3><p>Example Systems · 2021 – 2024</p><p>Built React dashboards and Python APIs.</p><h2>Education</h2><p>Example University · Computer Science</p><h2>Skills</h2><p>React, Python, SQL</p>');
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
  const fields = ['Name', 'Professional headline', 'Education'].map(name => page.getByRole('textbox', { name, exact: true }));
  const before = await Promise.all(fields.map(field => field.inputValue()));
  await page.getByLabel('Import resume locally').setInputFiles({
    name: 'synthetic-linkedin-export.pdf', mimeType: 'application/pdf', buffer: pdf
  });
  await page.getByText(/Imported locally/).waitFor();
  const draft = await page.getByLabel('Confirmed experience, one bullet per line').inputValue();
  for (const section of ['Example Candidate', 'Experience', 'React dashboards', 'Education', 'Computer Science', 'React, Python, SQL'])
    assert.ok(draft.includes(section), 'Missing text: ' + section);
  assert.deepEqual(await Promise.all(fields.map(field => field.inputValue())), before);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log('Synthetic LinkedIn-style PDF text imported locally. Structured fields remain manual.');
} finally { await browser.close(); }
