import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = new Date('2026-12-24T12:00:00Z');
try {
  const page = await browser.newPage({ acceptDownloads: true });
  await page.clock.install({ time: now });
  await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Private Person', country: 'India', skills: ['SQL'], bullets: ['Private experience'], isSample: false
  })));
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: {
    generatedAt: now.toISOString(), sourceStatus: [], jobs: [{
      id: 'a', title: 'Data Analyst', company: 'Acme', source: 'Feed', url: 'https://example.com/job',
      location: 'India', field: 'Data & Analytics', skills: ['SQL', 'Python'],
      skillEvidence: { SQL: 'required', Python: 'required' }, feedState: 'seen', lastSeenAt: now.toISOString()
    }]
  } }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#decision', { waitUntil: 'networkidle' });
  const button = page.getByRole('button', { name: 'Download decision brief' });
  await expect(button).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  assert.match(download.suggestedFilename(), /^job-match-lab-decision-.*\.md$/);
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const content = Buffer.concat(chunks).toString('utf8');
  assert.match(content, /Additional listings with hypothetical skills \(1\)/);
  assert.match(content, /https:\/\/example.com\/job/);
  assert.doesNotMatch(content, /Private Person|Private experience/);
  await expect(page.getByRole('status').filter({ hasText: 'Decision brief downloaded locally.' })).toBeVisible();
  console.log('Decision brief download browser check passed.');
} finally { await browser.close(); }
