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
  const page = await browser.newPage({ viewport:{ width:390, height:844 } });
  await setReferenceTime(page);
  await page.goto(process.env.APP_URL || 'http://127.0.0.1:5173/', { waitUntil:'networkidle' });
  await page.getByRole('heading', { name:'Find your next remote job step' }).waitFor();
  await page.getByRole('button', { name:'Try a sample' }).click();
  await page.getByText('Advanced career tools and explanations').click();
  await page.getByRole('heading', { name:'Sample result' }).waitFor();
  await page.getByText('Explore a career task with AI assumptions').click();
  await page.getByLabel('Example role').selectOption('project');
  await page.getByLabel('Imagine AI helps with').selectOption('1');
  await page.getByText('Practise for · Prepare project updates').waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole('button', { name:'Next step' }).click();
  await page.getByRole('heading', { name:'Check the evidence' }).waitFor();
  await page.getByRole('button', { name:'Next step' }).click();
  await page.getByRole('button', { name:'Finish example' }).click();
  await page.getByRole('button', { name:'Add my resume or skills' }).click();
  const dialog = page.getByRole('dialog', { name:'Edit your profile' });
  await dialog.getByLabel('Import resume locally').setInputFiles({ name:'example.txt', mimeType:'text/plain',
    buffer:Buffer.from('Jordan Lee\nData Analyst\nIndia\nSkills\nSQL, Excel\nExperience\nBuilt sales reports.') });
  await dialog.getByRole('button', { name:'Apply imported profile' }).click();
  await dialog.getByText('Import added to this draft.', { exact:false }).waitFor();
  await dialog.getByLabel('Country', { exact:true }).selectOption('India');
  await dialog.getByRole('button', { name:'Save profile' }).click();
  await page.getByText('Advanced career tools and explanations').click();
  await page.getByRole('heading', { name:'Your first result' }).waitFor();
  await page.getByRole('button', { name:'Browse remote jobs' }).click();
  await page.getByRole('heading', { name:'Explore remote jobs' }).waitFor();
  console.log('First steps, sample walkthrough, profile and mobile navigation passed.');
} finally { await browser.close(); }
