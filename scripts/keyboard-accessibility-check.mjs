import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { setReferenceTime } from './browser-test-clock.mjs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const base = process.env.APP_URL || 'http://127.0.0.1:4173/';
const checks = [];
const passed = name => checks.push({ name, status: 'passed' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await setReferenceTime(page);
  const now = process.env.TEST_REFERENCE_TIME || new Date().toISOString();
  await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Keyboard sample', country: 'India', skills: ['React'], bullets: [], isSample: true
  })));
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: {
    generatedAt: now, sourceStatus: [], jobs: [
      { id: 'keyboard-fixture', title: 'Example engineer',
        company: 'Example company', source: 'Fixture', url: 'https://example.com/jobs/1',
        location: 'India', field: 'Technology', feedState: 'seen', lastSeenAt: now,
        skills: ['React', 'SQL'], skillEvidence: { React: 'required', SQL: 'required' } },
      { id: 'keyboard-design-fixture', title: 'Example designer',
        company: 'Example studio', source: 'Fixture', url: 'https://example.com/jobs/2',
        location: 'India', field: 'Design & Creative', feedState: 'seen', lastSeenAt: now,
        skills: ['Figma'], skillEvidence: { Figma: 'required' } }
    ]
  } }));
  await page.goto(base.replace(/#.*$/, '') + '#decision', { waitUntil: 'networkidle' });
  const proof = page.getByRole('region', { name: 'Why this plan changes coverage' });
  await proof.getByRole('link', { name: /Open original listing/ }).first().waitFor();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Accessibility.enable');
  const tree = async () => (await cdp.send('Accessibility.getFullAXTree')).nodes.filter(n => !n.ignored);
  const has = (nodes, role, name) => nodes.some(n => n.role?.value === role && n.name?.value === name);
  let nodes = await tree();
  assert.ok(has(nodes, 'region', 'Why this plan changes coverage'));
  assert.ok(has(nodes, 'link', 'Open original listing for Example engineer at Example company'));
  assert.ok(has(nodes, 'spinbutton', 'Learning hours'));
  passed('Browser accessibility tree exposes the plan region, source link and budget label');

  const edit = page.getByRole('region', { name: 'Decision settings' })
    .getByRole('button', { name: 'Edit profile', exact: true });
  await edit.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Edit your profile' });
  await dialog.waitFor();
  assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)));
  await page.keyboard.press('Shift+Tab');
  assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)));
  await page.keyboard.press('Tab');
  assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)));
  nodes = await tree();
  assert.ok(has(nodes, 'dialog', 'Edit your profile'));
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await page.waitForFunction(el => el === document.activeElement, await edit.elementHandle());
  assert.ok(await edit.evaluate(el => el === document.activeElement));
  passed('Profile dialog opens by keyboard, traps focus and restores it on Escape');

  const summary = page.getByText('Compare planning strategies', { exact: true });
  await summary.focus();
  await page.keyboard.press('Space');
  await page.getByRole('heading', { name: 'Frequency first' }).waitFor();
  await page.keyboard.press('Space');
  assert.equal(await summary.evaluate(el => el.parentElement.open), false);
  await proof.getByRole('link', { name: /Open original listing/ }).first().focus();
  assert.ok(await proof.getByRole('link', { name: /Open original listing/ }).first().evaluate(el => el === document.activeElement));
  passed('Strategy disclosure and original source link are keyboard operable');

  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole('button', { name: 'Open menu' });
  await menu.focus();
  await page.keyboard.press('Enter');
  const explorer = page.getByRole('button', { name: 'Job explorer', exact: true });
  await explorer.focus();
  await page.keyboard.press('Enter');
  await page.locator('.job-row').first().waitFor();
  passed('Mobile navigation works by keyboard');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(base.replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  const fieldFilter = page.getByRole('combobox', { name: 'Field filter' });
  await fieldFilter.focus();
  await page.keyboard.press('t');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('[aria-label="Field filter"]')?.value === 'Technology');
  await page.getByRole('heading', { name: 'Example engineer' }).waitFor();
  assert.equal(await page.locator('.job-row').count(), 1);
  nodes = await tree();
  assert.ok(has(nodes, 'combobox', 'Field filter'));
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('[aria-label="Field filter"]')?.value === 'all');
  assert.equal(await page.locator('.job-row').count(), 2);
  passed('Field filter is named in the accessibility tree and selectable by keyboard');

  const report = { checks, limitation: 'Chromium accessibility tree and keyboard interaction checks. A Windows Narrator Speech recap separately verified selected live-page announcements. Audio recording and human usability were not measured.' };
  if (process.env.KEYBOARD_REPORT) await writeFile(process.env.KEYBOARD_REPORT, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} finally { await browser.close(); }
