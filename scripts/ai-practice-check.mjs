import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { setReferenceTime } from './browser-test-clock.mjs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
try {
  for (const viewport of [{ width:1440, height:900 }, { width:390, height:844 }]) {
    const page = await browser.newPage({ viewport });
    await setReferenceTime(page);
    await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#start',
      { waitUntil:'networkidle' });
    await page.getByRole('button', { name:'Try a sample' }).click();
    await page.getByText('Advanced career tools and explanations').click();
    const section = page.getByRole('region', { name:'How can I prepare for AI changing my work?' });
    await section.waitFor();
    const select = section.getByLabel('Skill to practise');
    const values = await select.locator('option').evaluateAll(options => options.map(o => o.value));
    assert.ok(values.length > 1);
    await select.selectOption(values[1]);
    await section.getByText('Check the result.', { exact:true }).waitFor();
    await section.getByText('See job ads mentioning this skill').click();
    assert.ok(await section.locator('li').count() >= 4);
    await section.getByText('Your confirmed skills stay unchanged.', { exact:false }).waitFor();
    await page.close();
  }
  console.log('AI practice guidance passed on desktop and mobile.');
} finally { await browser.close(); }
