import { setReferenceTime } from './browser-test-clock.mjs';
import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const chrome = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(chrome ? { executablePath: chrome } : {}), headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await setReferenceTime(page);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:5173').replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Explore remote jobs' }).waitFor();
  await mkdir('.evidence-private', { recursive: true });
  await page.screenshot({ path: '.evidence-private/home.png', fullPage: false });
  await page.getByLabel('Search title, company or skill').fill('React');
  assert.ok(await page.locator('.job-row').count() > 0, 'React search should return jobs');
  await page.getByRole('button', { name: 'Save application' }).click();
  await page.getByRole('button', { name: 'Tailor resume' }).click();
  await page.getByRole('heading', { name: 'Resume studio' }).waitFor();
  for (const name of ['Print / PDF', 'Save tailored version', 'Open ATS checker'])
    assert.ok(await page.getByRole('button', { name, exact: true }).isDisabled(), name + ' must reject sample data');
  await page.emulateMedia({ media: 'print' });
  assert.ok(await page.locator('.sample-resume-paper').isHidden(), 'Browser printing must hide sample claims');
  assert.ok(await page.getByText('Set up your profile before printing a resume.').isVisible());
  await page.emulateMedia({ media: 'screen' });
  const fixture = await browser.newPage();
  await fixture.setContent('<h1>Example resume</h1><p>Built a React dashboard.</p>');
  const pdf = await fixture.pdf();
  await fixture.close();
  await page.locator('input[type=file]').setInputFiles({ name: 'example.pdf', mimeType: 'application/pdf', buffer: pdf });
  await page.waitForFunction(() => document.querySelector('[role=status]')?.textContent !== 'Reading locally…');
  assert.match(await page.locator('.resume-import-panel').getByRole('status').textContent(), /Imported locally/);
  await page.getByRole('button', { name: 'Apply imported profile' }).click();
  assert.ok(await page.getByRole('button', { name: 'Print / PDF' }).isEnabled());
  assert.match(await page.getByLabel('Confirmed experience, one bullet per line').inputValue(), /React dashboard/);
  await page.getByText('Review wording').first().click();
  await page.getByRole('button', { name: /Use suggestion:/ }).first().click();
  await page.getByRole('button', { name: 'Save tailored version' }).click();
  await page.getByText('Version saved in this browser.').waitFor();
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  assert.ok(await page.locator('.mini-job').count() > 0, 'Saved job should appear in applications');
  await page.getByRole('button', { name: 'Skill simulator', exact: true }).click();
  await page.getByRole('heading', { name: 'Coverage impact' }).waitFor();
  await page.getByRole('button', { name: '+ Docker', exact: true }).click();
  await page.getByRole('button', { name: 'Find best combination' }).click();
  await page.getByRole('status').waitFor();
  await page.getByRole('button', { name: 'Reset scenario' }).click();
  assert.deepEqual(errors, []);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  assert.ok(await page.locator('.job-row').count() > 0);
  console.log('Browser smoke test passed: search, save, resume, tracker, simulator and mobile navigation.');
} finally {
  await browser.close();
}
