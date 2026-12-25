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
  const comparison = page.getByRole('region', { name: 'Optimize observed continuity' });
  await comparison.getByRole('button', { name: 'Compare continuity plan' }).click();
  await expect(comparison).toContainText('Continuity plan');
  await expect(comparison).toContainText('verified after the worst provider loss');
  assert.deepEqual(errors, []);
  const adoption = await browser.newPage();
  await adoption.clock.install({ time: now });
  await adoption.addInitScript(() => {
    localStorage.setItem('jml-profile', JSON.stringify({ name: 'Example', country: 'India', skills: ['SQL'], bullets: [], isSample: false }));
    localStorage.setItem('jml-decision', JSON.stringify({ budget: 20, goal: 'resilient' }));
  });
  const withSkill = (source, title, skill) => ({ ...observation(source, title, 'Acme'),
    skills: ['SQL', skill], skillEvidence: { SQL: 'required', [skill]: 'required' } });
  const alternatives = ['One', 'Two'].map(title => ({ ...withSkill('A', title, 'Python'),
    alternates: [withSkill('B', title, 'Python')] }));
  const choices = [...alternatives, withSkill('A', 'Three', 'Rust'), withSkill('B', 'Four', 'Rust')];
  await adoption.route('**/assets/jobs-*.json', route => route.fulfill({
    json: { generatedAt: now.toISOString(), sourceStatus: [], jobs: choices }
  }));
  await adoption.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#decision', { waitUntil: 'networkidle' });
  const proposal = adoption.getByRole('region', { name: 'Optimize observed continuity' });
  await proposal.getByRole('button', { name: 'Compare continuity plan' }).click();
  await expect(proposal).toContainText('2 verified after the worst provider loss');
  await proposal.getByRole('button', { name: 'Use continuity plan' }).click();
  await expect(adoption.getByText('Observed continuity plan selected.')).toBeVisible();
  await adoption.close();
  // Hold only the continuity worker to exercise cancellation and timeout
  // without depending on the speed of the test machine.
  const interrupted = await browser.newPage();
  await interrupted.clock.install({ time: now });
  await interrupted.addInitScript(() => {
    localStorage.setItem('jml-profile', JSON.stringify({ name: 'Example', country: 'India', skills: ['SQL'], bullets: [], isSample: false }));
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      constructor(url, options) {
        super(url, options);
        if (String(url).includes('continuity-worker')) this.postMessage = () => {};
      }
    };
  });
  await interrupted.route('**/assets/jobs-*.json', route => route.fulfill({
    json: { generatedAt: now.toISOString(), sourceStatus: [], jobs: choices }
  }));
  await interrupted.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#decision', { waitUntil: 'networkidle' });
  const pending = interrupted.getByRole('region', { name: 'Optimize observed continuity' });
  await pending.getByRole('button', { name: 'Compare continuity plan' }).click();
  await expect(pending).toContainText('Searching continuity combinations');
  await pending.getByRole('button', { name: 'Cancel continuity search' }).click();
  await expect(pending).toContainText('cancelled');
  await expect(pending.getByRole('button', { name: 'Compare continuity plan' })).toBeFocused();
  await pending.getByRole('button', { name: 'Compare continuity plan' }).click();
  await interrupted.clock.fastForward(16000);
  await expect(pending).toContainText('timed out');
  await expect(pending.getByRole('button', { name: 'Compare continuity plan' })).toBeEnabled();
  await interrupted.close();
  console.log('Provider continuity browser check passed.');
} finally { await browser.close(); }
