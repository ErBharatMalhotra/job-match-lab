import { chromium } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const reference = JSON.parse(readFileSync('src/data/jobs.json', 'utf8')).generatedAt;
  await page.clock.setFixedTime(new Date(reference));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#decision');
  const region = page.getByRole('region', { name: 'Search beyond the top 16 skills' });
  const start = Date.now();
  await region.getByRole('button', { name: 'Run broader search' }).click();
  await region.getByRole('status').getByText(/additional listings in/).waitFor({ timeout: 20000 });
  console.log(JSON.stringify({ viewport: '390x844', cpuThrottle: 4, elapsedMs: Date.now() - start,
    limitation: 'Headless Chromium with CPU throttling. Real device and network performance may differ.' }));
} finally { await browser.close(); }
