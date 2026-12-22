import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import axe from 'axe-core';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
const base = process.env.APP_URL || 'http://127.0.0.1:4173/';
try {
  const page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  async function checkAccessibility() {
    await page.evaluate(axe.source);
    const violations = await page.evaluate(async () => (await window.axe.run(document, {
      runOnly:{ type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] }
    })).violations.map(v => ({ id:v.id, targets:v.nodes.map(n => n.target) })));
    assert.deepEqual(violations, []);
  }
  await page.goto(base.replace(/#.*$/, '') + '#practice', { waitUntil:'networkidle' });
  await page.getByRole('heading', { name:'Assessment practice' }).waitFor();
  await checkAccessibility();
  const amazon = page.locator('.practice-card').filter({ has:page.getByRole('heading', { name:'Amazon-inspired' }) });
  await amazon.getByRole('button', { name:'Start practice' }).click();
  await checkAccessibility();
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name:'Next question' }).click();
  await page.getByRole('button', { name:'Return to packs' }).click();
  await page.reload({ waitUntil:'networkidle' });
  await page.getByRole('button', { name:'Resume practice' }).click();
  assert.match(await page.locator('.practice-meta').innerText(), /Question 2 of 5/);
  await page.getByRole('button', { name:'Previous' }).click();
  assert.equal(await page.getByRole('radio').first().isChecked(), true);
  await page.getByRole('button', { name:'Finish practice' }).click();
  await page.getByRole('button', { name:'Confirm finish' }).click();
  await page.getByText(/1 answered/).waitFor();
  await checkAccessibility();
  assert.equal(await page.locator('.practice-review').count(), 5);
  await page.getByRole('button', { name:'Back to practice packs' }).click();
  await page.getByRole('button', { name:'Timed · 6 minutes' }).click();
  await page.locator('.practice-card').filter({ has:page.getByRole('heading', { name:'Meta-inspired' }) })
    .getByRole('button', { name:'Start practice' }).click();
  await page.getByRole('timer', { name:'Time remaining' }).waitFor();
  await page.getByRole('button', { name:'Return to packs' }).click();
  await page.getByRole('button', { name:'Discard attempt' }).click();
  await page.getByRole('button', { name:'Confirm discard' }).click();
  await page.getByRole('button', { name:'Review results' }).click();
  assert.equal(await page.locator('.practice-review').count(), 5);
  assert.deepEqual(errors, []);
  console.log('Practice catalog, saved progress, scoring, timed mode and history passed.');
} finally { await browser.close(); }
