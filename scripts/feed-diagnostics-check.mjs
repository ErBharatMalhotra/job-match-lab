import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = new Date('2026-12-24T12:00:00Z');
try {
  const page = await browser.newPage();
  await page.clock.install({ time: now });
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: {
    generatedAt: now.toISOString(),
    sourceStatus: [{ source: 'RemoShift', state: 'failed', error: 'HTTP 403',
      checkedAt: now.toISOString(), retryAt: '2026-12-24T14:00:00Z' }],
    jobs: [{ id: '1', title: 'Analyst', company: 'Example', url: 'https://example.com/1', source: 'RemoShift', feedState: 'source_unavailable', lastSeenAt: now.toISOString() },
      { id: '2', title: 'Designer', company: 'Example', url: 'https://example.com/2', source: 'RemoShift', feedState: 'not_in_latest_feed', lastSeenAt: now.toISOString() }]
  } }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Source health/ }).click();
  const panel = page.locator('.source-health');
  await expect(panel).toContainText('1 absent from latest feed · 1 source check failed');
  await expect(panel).toContainText('Next retry eligible after');
  await expect(panel).toContainText('Access denied by source');
  await expect(panel.getByRole('link', { name: 'Visit source' })).toHaveAttribute('href', 'https://remoshift.com');
  console.log('Feed diagnostics browser check passed.');
} finally { await browser.close(); }
