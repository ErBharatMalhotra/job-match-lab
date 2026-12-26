import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
try {
  const page = await browser.newPage({ viewport:{ width:1440, height:900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:5173/').replace(/#.*$/, '') + '#discover', { waitUntil:'networkidle' });
  const input = page.getByLabel('Search title, company or skill');
  await input.waitFor();
  await page.evaluate(() => {
    document.addEventListener('input', event => {
      if (event.target.getAttribute('aria-label') !== 'Search title, company or skill') return;
      const start = performance.now();
      window.searchTiming = null;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        window.searchTiming = { ms:performance.now() - start };
      }));
    }, true);
  });
  const timings = [];
  for (const query of ['Python', 'Finance', 'React', 'Marketing', 'SQL', '', 'Python', 'Finance', 'React', 'Marketing', 'SQL', '']) {
    await input.fill(query);
    await page.waitForFunction(() => !!window.searchTiming);
    timings.push((await page.evaluate(() => window.searchTiming.ms)));
  }
  await input.fill('Python SQL');
  await expect(page.locator('.result-count')).toBeVisible();
  const count = await page.locator('.result-count').innerText();
  const rows = await page.locator('.job-row').allTextContents();
  await input.fill('Python, SQL');
  await expect(page.locator('.result-count')).toHaveText(count);
  assert.deepEqual(await page.locator('.job-row').allTextContents(), rows);
  assert.deepEqual(errors, []);
  const sorted = [...timings].sort((a, b) => a - b);
  console.log(JSON.stringify({ interactions:timings.length, medianMs:Number(((sorted[5] + sorted[6]) / 2).toFixed(1)),
    maxMs:Number(sorted.at(-1).toFixed(1)), method:'Input event to second animation frame; local browser harness, not field latency.' }));
} finally {
  await browser.close();
}
