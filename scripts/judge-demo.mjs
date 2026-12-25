import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { setReferenceTime } from './browser-test-clock.mjs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const url = process.env.APP_URL || 'http://127.0.0.1:4173/';
const screenshots = process.argv.includes('--screenshots');
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await setReferenceTime(page);
  await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Demo profile', country: 'United States', skills: ['JavaScript', 'React', 'Git'],
    bullets: [], isSample: true
  })));
  if (screenshots) await mkdir('.evidence-private/judge-demo', { recursive: true });
  const shot = async name => {
    if (screenshots) await page.screenshot({ path: '.evidence-private/judge-demo/' + name + '.png' });
  };
  const response = await page.goto(url.replace(/#.*$/, '') + '#decision', { waitUntil: 'networkidle' });
  assert.equal(response.status(), 200);
  await page.getByRole('heading', { name: 'Apply now or learn first' }).waitFor();
  const summary = page.getByRole('region', { name:'Current plan summary' });
  await summary.getByText(/Sample profile/).waitFor();
  await summary.getByText('Additional listings with plan').waitFor();
  const summaryBox = await summary.boundingBox();
  const settingsBox = await page.getByRole('region', { name:'Decision settings' }).boundingBox();
  assert.ok(summaryBox && settingsBox && summaryBox.y < settingsBox.y, 'Plan summary precedes settings');
  const proof = page.getByRole('region', { name: 'Why this plan changes coverage' });
  await proof.waitFor();
  const examples = await proof.locator('article').count();
  if (examples) {
    await proof.getByText('Hypothetical additions').first().waitFor();
    await proof.getByRole('link', { name: /Open original listing/ }).first().waitFor();
  } else await proof.getByText(/No additional listing can be explained/).waitFor();
  await shot('01-decision');
  await page.getByLabel('Planning goal').selectOption('resilient');
  await page.getByRole('heading', { name: 'Source sensitivity' }).waitFor();
  await page.getByRole('heading', { name: 'Source sensitivity' }).scrollIntoViewIfNeeded();
  await shot('02-source-sensitivity');
  await page.getByLabel('Planning goal').selectOption('coverage');
  const stability = page.getByText('Check skill-plan stability', { exact: true });
  if (await stability.count()) {
    await stability.click();
    await page.getByLabel('Skill to vary').waitFor();
    await shot('03-skill-stability');
    await stability.click();
  }
  const risk = page.getByText('Stress-test learning estimates', { exact: true });
  if (await risk.count()) {
    await risk.click();
    await page.getByText(/Current plan at upper estimates/).waitFor();
    await page.getByText(/Plan using upper estimates/).waitFor();
    await shot('03-estimate-risk');
    await risk.click();
  }
  const strategies = page.getByText('Compare planning strategies', { exact: true });
  await strategies.click();
  await page.getByRole('heading', { name: 'Frequency first' }).waitFor();
  await page.getByRole('heading', { name: 'Cheapest first' }).waitFor();
  await shot('02-strategies');
  await strategies.click();
  await page.getByLabel('Learning hours', { exact: true }).fill('80');
  await page.getByRole('button', { name: 'Analyze budget trade-offs' }).click();
  await page.getByRole('heading', { name: '10h budget' }).waitFor();
  await shot('02-budget');
  await page.getByText('Inspect changes').first().click();
  assert.equal(await page.locator('.frontier-row details[open]').count(), 1);
  await shot('03-sources');
  const broader = page.getByRole('region', { name: 'Search beyond the top 16 skills' });
  await broader.getByRole('button', { name: 'Run broader search' }).click();
  const usePlan = broader.getByRole('button', { name: 'Use this plan in the dashboard' });
  await usePlan.waitFor({ timeout: 20000 });
  await shot('04-broader-search');
  await usePlan.click();
  await page.getByRole('button', { name: 'Restore standard plan' }).waitFor();
  await shot('05-selected-plan');
  await page.getByRole('button', { name: 'Restore standard plan' }).click();
  await broader.getByRole('button', { name: 'Use this plan in the dashboard' }).waitFor();
  const mobile = await browser.newPage({ viewport:{ width:390, height:844 } });
  await setReferenceTime(mobile);
  await mobile.goto(url.replace(/#.*$/, '') + '#decision', { waitUntil:'networkidle' });
  const mobileSummary = mobile.getByRole('region', { name:'Current plan summary' });
  await mobileSummary.getByText(/Sample profile/).waitFor();
  const mobileSummaryBox = await mobileSummary.boundingBox();
  const mobileSettingsBox = await mobile.getByRole('region', { name:'Decision settings' }).boundingBox();
  assert.ok(mobileSummaryBox && mobileSettingsBox && mobileSummaryBox.y < mobileSettingsBox.y,
    'Mobile plan summary precedes settings');
  await mobile.close();
  console.log('Judge walkthrough passed: source sensitivity, budget comparison, source inspection and reversible plan adoption.');
} finally { await browser.close(); }
