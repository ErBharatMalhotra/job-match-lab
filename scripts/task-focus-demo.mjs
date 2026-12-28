import { chromium } from '@playwright/test';
import { existsSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { setReferenceTime } from './browser-test-clock.mjs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
const screenshots = process.argv.includes('--screenshots');
if (screenshots) mkdirSync('.evidence-private/task-focus-demo', { recursive:true });
try {
  for (const viewport of [{ width:1440, height:900 }, { width:390, height:844 }]) {
    const page = await browser.newPage({ viewport });
    await setReferenceTime(page);
    await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
      name:'Illustrative demo profile', country:'United States', skills:['SQL','Git'], bullets:[], isSample:false
    })));
    const url = (process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#start';
    await page.goto(url, { waitUntil:'networkidle' });
    await page.getByText('Advanced career tools and explanations').click();
    await page.getByRole('heading', { name:'Your first result' }).waitFor();
    await page.getByText('Explore a career task with AI assumptions').click();
    await page.getByLabel('Example role').selectOption('project');
    await page.getByLabel('Imagine AI helps with').selectOption('0');
    await page.getByText('Practise for · Resolve stakeholder priorities').waitFor();
    await page.getByLabel('Imagine AI helps with').selectOption('1');
    await page.getByText('Practise for · Prepare project updates').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (screenshots) await page.screenshot({ path:'.evidence-private/task-focus-demo/' + viewport.width + '.png', fullPage:true });
    const options = page.locator('.task-focus > ul > li');
    if (await options.count()) {
      await options.first().getByText('Inspect listings').click();
      assert.ok(await options.first().getByRole('link').count() > 0);
    }
    await page.close();
  }
  console.log('Task comparison demo passed on desktop and mobile. Counts depend on the loaded index.');
} finally { await browser.close(); }
