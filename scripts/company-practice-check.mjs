import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import axe from 'axe-core';
const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
try {
  const page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#practice', { waitUntil:'networkidle' });
  await page.getByRole('button', { name:'Explore company paths' }).click();
  await page.getByText('50 of 50 paths').waitFor();
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly:{ type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] }
  })).violations.map(v => v.id));
  assert.deepEqual(violations, []);
  await page.setViewportSize({ width:390, height:844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.setViewportSize({ width:1440, height:1000 });
  await page.getByLabel('Search companies, roles or skills').fill('Wishup');
  await page.getByText('1 of 50 paths').waitFor();
  await page.getByRole('button', { name:'Open path' }).click();
  await page.getByRole('heading', { name:'Wishup · Virtual assistant', exact:true }).waitFor();
  await page.getByText('Published process example').waitFor();
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name:'Check answer' }).click();
  await page.getByLabel('Your response').fill('A scoped response with the relevant quantities.');
  await page.getByRole('button', { name:'Review response' }).click();
  await page.getByRole('checkbox').first().check();
  await page.reload({ waitUntil:'networkidle' });
  await page.getByRole('button', { name:'Explore company paths' }).click();
  await page.getByLabel('Search companies, roles or skills').fill('Wishup');
  await page.getByRole('button', { name:'Resume path' }).click();
  await page.getByRole('button', { name:/1\. Numerical aptitude/ }).click();
  await page.getByText('Self-review checklist').waitFor();
  await page.getByRole('button', { name:'Reset this path' }).click();
  await page.getByRole('button', { name:'Confirm reset' }).click();
  await page.getByRole('button', { name:'All company paths' }).click();
  await page.getByLabel('Search companies, roles or skills').fill('TCS');
  await page.getByRole('button', { name:'Open path' }).click();
  await page.getByRole('button', { name:/Coding reasoning/ }).click();
  await page.getByRole('button', { name:'Open executable lab' }).click();
  await page.getByRole('button', { name:'Back to company path' }).click();
  await page.getByRole('heading', { name:/Stage 4 · Coding reasoning/ }).waitFor();
  await page.getByRole('button', { name:'All company paths' }).click();
  await page.getByRole('button', { name:'Back to practice packs' }).click();
  await page.getByRole('button', { name:'Open code & SQL lab' }).click();
  const editor = page.getByLabel('Code editor');
  await editor.fill('function solution(ids) { return [...new Set(ids)]; }');
  await page.getByRole('button', { name:'Run tests' }).click();
  await page.getByText('3 / 3 checks passed').waitFor({ timeout:15000 });
  await editor.fill('function solution(ids) { while (true) {} }');
  await page.getByRole('button', { name:'Run tests' }).click();
  await page.getByText('Time limit exceeded.').waitFor({ timeout:15000 });
  await page.getByRole('combobox').selectOption('customer-orders');
  await editor.fill('SELECT c.name, COUNT(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id=c.id GROUP BY c.id, c.name ORDER BY c.name;');
  await page.getByRole('button', { name:'Run tests' }).click();
  await page.getByText('2 / 2 checks passed').waitFor({ timeout:15000 });
  await editor.fill('SELECT * FROM missing_table');
  await page.getByRole('button', { name:'Run tests' }).click();
  await page.getByText(/no such table/i).waitFor({ timeout:15000 });
  assert.deepEqual(errors, []);
  console.log('Company paths, saved reviews, reset, JavaScript timeout and SQLite checks passed.');
} finally { await browser.close(); }
