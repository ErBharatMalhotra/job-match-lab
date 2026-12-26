import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { setReferenceTime } from './browser-test-clock.mjs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = process.env.TEST_REFERENCE_TIME || new Date().toISOString();
const common = { title: 'Software Engineer', company: 'Example', location: 'India',
  skills: ['Python'], skillEvidence: { Python: 'required' }, field: 'Technology',
  feedState: 'seen', lastSeenAt: now, lastCheckedAt: now };
const jobs = [
  { ...common, id: 'a', source: 'A', url: 'https://example.com/a' },
  { ...common, id: 'b', source: 'B', url: 'https://example.com/b', title: 'Software Engineer (Remote)' }
];
let servedJobs = jobs;
try {
  const page = await browser.newPage();
  await setReferenceTime(page);
  await page.route('**/assets/jobs-*.json', route => route.fulfill({
    json: { generatedAt: now, jobs: servedJobs, sourceStatus: [] }
  }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await page.locator('.job-row').first().waitFor();
  assert.equal(await page.locator('.job-row').count(), 1);
  await page.getByLabel('Source filter').selectOption('B');
  assert.equal(await page.locator('.job-row').count(), 1);
  await page.getByRole('heading', { name: 'Other sources for this role' }).waitFor();
  assert.equal(await page.locator('.detail-actions a[href="https://example.com/b"]').count(), 1);
  assert.equal(await page.locator('.source-note a[href="https://example.com/b"]').count(), 1);
  assert.equal(await page.locator('.detail-section a[href="https://example.com/a"]').count(), 1);
  assert.equal(await page.locator('.detail-section a[href="https://example.com/b"]').count(), 0);
  await page.getByRole('button', { name: 'Save application' }).click();
  const storedSelection = await page.evaluate(() => JSON.parse(localStorage.getItem('jml-saved') || '{}').a?.job);
  assert.equal(storedSelection?.id, 'a');
  assert.equal(storedSelection?.source, 'B');
  assert.equal(storedSelection?.url, 'https://example.com/b');
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  assert.equal(await page.locator('.mini-job').count(), 1);
  await page.getByRole('button', { name: 'Open application kit for Software Engineer' }).click();
  assert.equal(await page.getByRole('link', { name: 'View original listing' }).getAttribute('href'),
    'https://example.com/b');
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  await page.evaluate(job => localStorage.setItem('jml-saved', JSON.stringify({
    [job.id]: { status: 'Applied', job }
  })), jobs[1]);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByRole('button', { name: 'Unsave application' }).waitFor();
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  assert.equal(await page.locator('.mini-job').count(), 1);
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByRole('button', { name: 'Unsave application' }).click();
  await page.getByRole('button', { name: 'Save application' }).waitFor();
  await page.evaluate(job => localStorage.setItem('jml-saved', JSON.stringify({
    a: { job: { ...job[0], alternates: [{ id: 'b', source: 'B', url: job[1].url }] }, status: 'Applied', activity: [] }
  })), jobs);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByLabel('Source filter').selectOption('B');
  await page.getByRole('button', { name: 'Open application kit' }).click();
  assert.equal(await page.getByRole('link', { name: 'View original listing' }).getAttribute('href'), jobs[1].url);
  assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('jml-saved') || '{}').a.job.url)), jobs[0].url,
    'Opening another provider kit must preserve the saved snapshot until explicit review');

  await page.evaluate(job => localStorage.setItem('jml-saved', JSON.stringify({
    a: { job: { ...job[0], alternates: [] }, status: 'Applied' },
    b: { job: { ...job[1], alternates: [] }, status: 'Saved' }
  })), jobs);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByLabel('Source filter').selectOption('B');
  await page.getByRole('button', { name: 'Unsave application' }).click();
  assert.deepEqual(Object.keys(await page.evaluate(() => JSON.parse(localStorage.getItem('jml-saved') || '{}'))), ['a']);

  await page.evaluate(job => localStorage.setItem('jml-saved', JSON.stringify({
    a: { job: { ...job[0], alternates: [{ id: 'b', source: 'B', url: job[1].url }] }, status: 'Applied' }
  })), jobs);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByLabel('Source filter').selectOption('B');
  await page.getByRole('button', { name: 'Unsave application' }).waitFor();
  await page.getByRole('button', { name: 'Unsave application' }).click();
  assert.deepEqual(Object.keys(await page.evaluate(() => JSON.parse(localStorage.getItem('jml-saved') || '{}'))), []);

  await page.evaluate(job => localStorage.setItem('jml-saved', JSON.stringify({
    a: { job: { ...job[0], alternates: [{ id: 'b', source: 'B', url: job[1].url }] }, status: 'Applied' }
  })), jobs);
  servedJobs = [jobs[1]];
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByLabel('Source filter').selectOption('B');
  await page.getByRole('button', { name: 'Unsave application' }).waitFor();
  await page.getByRole('button', { name: 'Open application kit' }).click();
  await page.getByText(/already marked as applied or later/).waitFor();
  assert.equal(await page.getByText(/already marked as applied or later/).count(), 1);
  assert.equal(await page.getByRole('link', { name: 'View original listing' }).getAttribute('href'), jobs[1].url);
  const retainedSources = await page.evaluate(() => {
    const entry = JSON.parse(localStorage.getItem('jml-saved') || '{}').a;
    return { keys: Object.keys(JSON.parse(localStorage.getItem('jml-saved') || '{}')),
      id: entry?.job?.id, selectedSourceId: entry?.job?.selectedSourceId,
      alternates: entry?.job?.alternates };
  });
  assert.deepEqual(retainedSources.keys, ['a']);
  assert.equal(retainedSources.id, 'a');
  assert.equal(retainedSources.selectedSourceId, undefined);
  assert.equal(retainedSources.alternates.find(item => item.source === 'B')?.url, jobs[1].url);
  servedJobs = jobs;

  await page.evaluate(job => localStorage.setItem('jml-saved', JSON.stringify({
    a: { job: { ...job[0], alternates: [] }, status: 'Applied', activity: [{ id: 'kept-note', type: 'note', text: 'Keep this history', createdAt: new Date().toISOString() }] }
  })), jobs);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  await page.getByRole('button', { name: 'Remove application for Software Engineer' }).click();
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByLabel('Source filter').selectOption('B');
  await page.getByRole('button', { name: 'Open application kit' }).click();
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  assert.equal(await page.getByLabel('Status for Software Engineer').inputValue(), 'Applied');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('jml-saved') || '{}').a.activity?.[0]?.id), 'kept-note');

  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.getByLabel('Source filter').selectOption('B');
  await page.getByRole('button', { name: 'Open application kit' }).click();
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  await page.getByRole('button', { name: 'Remove application for Software Engineer' }).click();
  await page.getByRole('button', { name: 'Application kit', exact: true }).click();
  assert.equal(await page.getByRole('link', { name: 'View original listing' }).count(), 0);
  console.log('Grouped source selection, application identity, kit URL, duplicate matching, undo history and stale kit target passed.');
} finally {
  await browser.close();
}
