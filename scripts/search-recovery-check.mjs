import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = new Date('2026-12-24T12:00:00Z');
const job = { id: 'a', title: 'Data Analyst', company: 'Acme', source: 'Feed',
  url: 'https://example.com/a', location: 'India', skills: ['SQL'], field: 'Data & Analytics',
  feedState: 'seen', lastSeenAt: now.toISOString() };
try {
  const page = await browser.newPage();
  await page.clock.install({ time: now });
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: {
    generatedAt: now.toISOString(), sourceStatus: [], jobs: [job]
  } }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  const search = page.getByLabel('Search title, company or skill');
  await search.fill('Rust');
  const suggestions = page.getByLabel('Search suggestions');
  await expect(suggestions).toBeVisible();
  await suggestions.getByRole('button', { name: /Clear search words · 1/ }).click();
  await expect(search).toHaveValue('');
  await expect(page.locator('.job-row')).toHaveCount(1);
  await expect(suggestions).toHaveCount(0);
  console.log('Search recovery browser check passed.');
} finally { await browser.close(); }
