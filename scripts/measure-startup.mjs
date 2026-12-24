import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const base = process.env.APP_URL || 'http://127.0.0.1:4173/';
const samples = [];
try {
  for (let i = 0; i < 3; i++) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__longTasks = [];
      new PerformanceObserver(list => window.__longTasks.push(...list.getEntries().map(e => e.duration)))
        .observe({ type: 'longtask', buffered: true });
    });
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Explore remote jobs' }).waitFor();
    await page.locator('.job-row').first().waitFor();
    samples.push(await page.evaluate(() => ({
      elapsedMs: Math.round(performance.now()),
      longTaskMs: Math.round(window.__longTasks.reduce((sum, n) => sum + n, 0)),
      jsTransferBytes: performance.getEntriesByType('resource').filter(e => e.name.endsWith('.js'))
        .reduce((sum, e) => sum + e.transferSize, 0),
      resourceCount: performance.getEntriesByType('resource').length
    })));
    await context.close();
  }
  console.log(JSON.stringify({ samples, limitation: 'Local browser measurements after network idle; timings depend on device and network.' }, null, 2));
} finally { await browser.close(); }
