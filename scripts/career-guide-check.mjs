import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
try {
  for (const viewport of [{ width:1440, height:900 }, { width:390, height:844 }]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto((process.env.APP_URL || 'http://127.0.0.1:4387/').replace(/#.*$/, '') + '#start', { waitUntil:'networkidle' });
    await page.getByRole('button', { name:'Try a sample' }).click();
    await page.getByText('Advanced career tools and explanations').click();
    const guide = page.getByRole('region', { name:'Your next career step' });
    await guide.waitFor();
    await guide.getByText('Adjust my preferences').click();
    await guide.getByLabel('Your current field').selectOption('Customer Support');
    await guide.getByLabel('Priority').selectOption('growth');
    await guide.getByLabel('Practice time (hours)').fill('0');
    await guide.getByText('No suggestion fits the available evidence and practice time.', { exact:false }).waitFor();
    await guide.getByText('Explain this field simply').click();
    await guide.getByText('Human decision', { exact:true }).waitFor();
    await guide.getByText('Try a practical scenario').click();
    await guide.getByLabel('Practice field').selectOption('Customer Support');
    await guide.getByLabel('Your response').fill('I will check the payment and follow up today.');
    await guide.getByRole('button', { name:'Check response' }).click();
    assert.equal(await guide.getByText('Keyword found', { exact:false }).count(), 3);
    await guide.getByText('See sample answer').click();
    assert.deepEqual(errors, []);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'horizontal overflow');
    await page.addInitScript(() => {
      const existing = JSON.parse(localStorage.getItem('jml-profile') || 'null');
      if (!existing || existing.isSample) localStorage.setItem('jml-profile', JSON.stringify({
        name:'Test profile', country:'India', headline:'Customer Support', skills:['Excel'], bullets:[], isSample:false
      }));
    });
    await page.reload({ waitUntil:'networkidle' });
    await page.getByText('Advanced career tools and explanations').click();
    const savedGuide = page.getByRole('region', { name:'Your next career step' });
    await savedGuide.waitFor();
    await savedGuide.getByText('Adjust my preferences').click();
    await savedGuide.getByText('Try a practical scenario').click();
    await savedGuide.getByLabel('Practice field').selectOption('Customer Support');
    await savedGuide.getByLabel('Your response').fill('Check the payment and follow up today.');
    await savedGuide.getByRole('button', { name:'Check response' }).click();
    await savedGuide.getByLabel('Your current field').selectOption('Technology');
    await savedGuide.getByLabel('Practice field').selectOption('Customer Support');
    assert.equal(await savedGuide.getByLabel('Your response').inputValue(), 'Check the payment and follow up today.');
    await page.reload({ waitUntil:'networkidle' });
    await page.getByText('Advanced career tools and explanations').click();
    await savedGuide.getByText('Try a practical scenario').click();
    await savedGuide.getByLabel('Practice field').selectOption('Customer Support');
    assert.equal(await savedGuide.getByLabel('Your response').inputValue(), 'Check the payment and follow up today.');
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('jml-profile')).skills), ['Excel']);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('Career guide passed desktop and mobile browser checks.');
} finally { await browser.close(); }
