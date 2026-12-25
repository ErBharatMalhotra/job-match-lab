import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = new Date('2026-12-24T12:00:00Z');
const observation = (source, title, company) => ({
  id: source + ':' + title, source, title, company, location: 'India',
  url: 'https://example.com/' + source, field: 'Data & Analytics',
  skills: ['SQL', 'Python'], skillEvidence: { SQL: 'required', Python: 'required' },
  feedState: 'seen', lastSeenAt: now.toISOString()
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.install({ time: now });
  await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Example', country: 'India', skills: ['SQL'], bullets: [], isSample: false
  })));
  const jobs = [
    { ...observation('A', 'Data Analyst', 'Acme'), alternates: [observation('B', 'Data Analyst', 'Acme')] },
    observation('C', 'Research Analyst', 'Example')
  ];
  await page.route('**/assets/jobs-*.json', route => route.fulfill({
    json: { generatedAt: now.toISOString(), sourceStatus: [], jobs }
  }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#decision', { waitUntil: 'networkidle' });
  const panel = page.getByRole('region', { name: 'Observed provider continuity' });
  await expect(panel).toContainText('1 of 2 verified plan listings');
  await expect(panel).toContainText('1 of these listings retain');
  await panel.getByText('Inspect continuity evidence').click();
  assert.equal(await panel.getByRole('link', { name: 'B · Data Analyst · Acme' }).getAttribute('href'), 'https://example.com/B');
  assert.deepEqual(errors, []);
  console.log('Provider continuity browser check passed.');
} finally { await browser.close(); }
