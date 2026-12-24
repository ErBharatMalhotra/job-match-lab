import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = new Date('2026-12-24T12:00:00Z');
const observation = (id, source) => ({
  id, source, title: 'Data Analyst', company: 'Acme', location: 'India',
  url: 'https://example.com/' + id, field: 'Data & Analytics', skills: ['SQL'],
  skillEvidence: { SQL: 'required' }, feedState: 'seen', lastSeenAt: now.toISOString()
});
try {
  const page = await browser.newPage();
  await page.clock.install({ time: now });
  await page.addInitScript(() => {
    if (!localStorage.getItem('jml-searches')) localStorage.setItem('jml-searches', JSON.stringify({ items: [{
      id: 'fixture', criteria: { query: 'SQL', country: 'India', source: 'Other', field: 'all' }, seen: ['a', 'b']
    }] }));
  });
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: {
    generatedAt: now.toISOString(), sourceStatus: [],
    jobs: [observation('a', 'Feed'), observation('b-new', 'Other')]
  } }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#searches', { waitUntil: 'networkidle' });
  await expect(page.getByText('Data Analyst', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mark all seen' }).click();
  await expect(page.getByText('No new matches in the current index.')).toBeVisible();
  console.log('Provider-specific saved search browser check passed.');
} finally { await browser.close(); }
