import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import axe from 'axe-core';
import { SKILLS } from '../src/lib/matching.js';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const base = process.env.APP_URL || 'http://127.0.0.1:4173/';
const now = process.env.TEST_REFERENCE_TIME || new Date().toISOString();
const jobs = ['SQL', 'Python'].map((skill, i) => ({
  id: String(i), title: 'Example ' + skill, company: 'Example', source: 'Test',
  url: 'https://example.com/' + i, location: 'India', field: 'Technology',
  skills: [skill], skillEvidence: { [skill]: 'required' }, feedState: 'seen', lastSeenAt: now
}));
async function setup(mode = 'normal', fixture = {}) {
  const page = await browser.newPage();
  if (fixture.clock) await page.clock.install({ time: new Date(fixture.clock) });
  await page.addInitScript(({ mode, settings }) => {
    localStorage.setItem('jml-profile', JSON.stringify({ name: 'Example', country: 'India', skills: [], bullets: [], isSample: false }));
    if (settings) localStorage.setItem('jml-decision', JSON.stringify(settings));
    if (mode !== 'normal') window.Worker = class {
      postMessage() { if (mode === 'fail') queueMicrotask(() => this.onerror?.()); }
      terminate() {}
    };
  }, { mode, settings: fixture.settings });
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: { generatedAt: now, jobs: fixture.jobs || jobs, sourceStatus: [] } }));
  await page.goto(base.replace(/#.*$/, '') + '#decision', { waitUntil: 'networkidle' });
  return page;
}
try {
  const page = await setup();
  const region = page.getByRole('region', { name: 'Search beyond the top 16 skills' });
  const start = region.getByRole('button', { name: 'Run broader search' });
  await start.focus();
  await page.keyboard.press('Enter');
  await region.getByRole('status').getByText(/additional listings in/).waitFor();
  await region.getByText('Inspect covered listings').click();
  assert.equal(await region.getByRole('link').count(), 2);
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => (await window.axe.run(
    document.querySelector('[aria-labelledby="refine-title"]')
  )).violations.map(v => v.id));
  assert.deepEqual(violations, []);
  await region.getByRole('button', { name: 'Use this plan in the dashboard' }).click();
  await page.getByRole('button', { name: 'Restore standard plan' }).waitFor();
  await page.getByRole('button', { name: 'Applications', exact: true }).click();
  await page.getByRole('button', { name: 'Apply or learn', exact: true }).click();
  await page.getByRole('button', { name: 'Restore standard plan' }).waitFor();
  await page.getByRole('button', { name: 'Restore standard plan' }).click();
  await page.getByLabel('Learning hours', { exact: true }).fill('0');
  assert.equal(await region.getByRole('link').count(), 0, 'Changed settings clear old results');
  await page.close();
  const hanging = await setup('hang');
  const button = hanging.getByRole('button', { name: 'Run broader search' });
  await button.click();
  await hanging.getByRole('button', { name: 'Cancel search' }).click();
  await hanging.waitForFunction(el => document.activeElement === el, await button.elementHandle());
  await hanging.close();
  const failed = await setup('fail');
  await failed.getByRole('button', { name: 'Run broader search' }).click();
  await failed.getByRole('status').filter({ hasText: 'Your original plan is unchanged.' }).waitFor();
  assert.ok(await failed.getByRole('button', { name: 'Run broader search' }).isEnabled());
  await failed.close();
  const skills = SKILLS.slice(0, 17);
  const rareJobs = skills.flatMap((skill, i) => Array.from({ length: i < 16 ? 2 : 1 }, (_, n) => ({
    ...jobs[0], id: `${i}-${n}`, title: `Example ${skill}`, skills: [skill], skillEvidence: { [skill]: 'required' }
  })));
  const costs = Object.fromEntries(skills.map((skill, i) => [skill, i < 16 ? 1000 : 1]));
  const rare = await setup('normal', { jobs: rareJobs, settings: { budget: 1, costs } });
  const rareRegion = rare.getByRole('region', { name: 'Search beyond the top 16 skills' });
  await rareRegion.getByRole('button', { name: 'Run broader search' }).click();
  await rareRegion.getByRole('button', { name: 'Use this plan in the dashboard' }).click();
  await rare.getByText('Broader-search plan selected.', { exact: true }).waitFor();
  const cost = rare.getByLabel(skills[16] + ' learning hours');
  await cost.fill('');
  await cost.pressSequentially('15');
  assert.equal(await cost.inputValue(), '15', 'An out-of-pool estimate remains editable');
  assert.equal(await rare.getByText('Broader-search plan selected.', { exact: true }).count(), 0);
  await rare.getByRole('button', { name: 'Applications', exact: true }).click();
  await rare.getByRole('button', { name: 'Apply or learn', exact: true }).click();
  assert.equal(await rare.getByLabel(skills[16] + ' learning hours').inputValue(), '15',
    'An edited out-of-pool estimate remains available after navigation');
  await rare.close();
  const clock = Date.parse(now);
  const expiring = await setup('normal', { clock, jobs: [{ ...jobs[0], lastSeenAt: new Date(clock - 48 * 3600000 + 30000).toISOString() }] });
  const expiryRegion = expiring.getByRole('region', { name: 'Search beyond the top 16 skills' });
  await expiryRegion.getByRole('button', { name: 'Run broader search' }).click();
  await expiryRegion.getByRole('button', { name: 'Use this plan in the dashboard' }).waitFor();
  await expiring.clock.fastForward(61000);
  assert.equal(await expiryRegion.getByRole('button', { name: 'Use this plan in the dashboard' }).count(), 0, 'Expired data clears reviewed results');
  await expiring.close();
  console.log('Broader search, source links, stale-result reset and keyboard cancellation passed.');
} finally { await browser.close(); }
