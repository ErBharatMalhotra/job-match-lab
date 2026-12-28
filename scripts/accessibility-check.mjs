import { setReferenceTime } from './browser-test-clock.mjs';
import { chromium } from '@playwright/test';
import axe from 'axe-core';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const url = process.env.APP_URL || 'http://127.0.0.1:5173/';
const results = [];
async function scan(page, name) {
  await page.evaluate(axe.source);
  const result = await page.evaluate(async () => await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
  }));
  const violations = result.violations.map(v => ({
    id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target)
  }));
  results.push({ page: name, passedRules: result.passes.length, violations });
}
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await setReferenceTime(page);
  await page.goto(url.replace(/#.*$/, '') + '#start', { waitUntil:'networkidle' });
  await scan(page, 'Start here');
  await page.getByRole('button', { name:'Try a sample' }).click();
  await page.getByText('Advanced career tools and explanations').click();
  await scan(page, 'Guided sample');
  await page.getByText('Explore a career task with AI assumptions').click();
  await scan(page, 'Career task assumptions');
  await page.goto((url).replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await page.locator('.job-row').first().waitFor();
  await scan(page, 'Explorer desktop');
  await page.getByRole('button', { name: 'Open application kit' }).click();
  await page.getByRole('heading', { name: 'Application kit' }).waitFor();
  await scan(page, 'Application kit');
  await page.getByRole('button', { name: 'Saved searches', exact: true }).click();
  await page.getByRole('heading', { name: 'Saved searches' }).waitFor();
  await scan(page, 'Saved searches');
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.locator('.profile-button').click();
  await scan(page, 'Profile dialog');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Apply or learn', exact: true }).click();
  await page.getByRole('heading', { name: 'Apply now or learn first' }).waitFor();
  await scan(page, 'Apply or learn');
  await page.getByLabel('Planning goal').selectOption('resilient');
  await scan(page, 'Source sensitivity');
  await page.getByLabel('Planning goal').selectOption('coverage');
  await page.getByText('Check skill-plan stability', { exact: true }).click();
  await scan(page, 'Skill plan stability');
  await page.getByText('Check skill-plan stability', { exact: true }).click();
  await page.getByText('Stress-test learning estimates', { exact: true }).click();
  await scan(page, 'Learning estimate stress test');
  await page.getByText('Stress-test learning estimates', { exact: true }).click();
  await page.getByText('Compare planning strategies', { exact: true }).click();
  await scan(page, 'Planning strategy comparison');
  await page.getByText('Compare planning strategies', { exact: true }).click();
  await page.getByRole('button', { name: 'Compare scenarios' }).click();
  await page.getByRole('heading', { name: 'Scenario 1 results' }).waitFor();
  await scan(page, 'Opportunity scenarios');
  await page.getByRole('button', { name: 'Analyze budget trade-offs' }).click();
  await scan(page, 'Budget trade-offs');
  await page.setViewportSize({ width: 390, height: 844 });
  await scan(page, 'Mobile apply or learn');
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const name of ['Resume studio', 'Applications', 'Skill simulator']) {
    await page.getByRole('button', { name, exact: true }).click();
    await scan(page, name);
    if (name === 'Resume studio') {
      await page.getByLabel('Target job').selectOption({ index: 1 });
      await page.locator('.resume-evidence-check > summary').click();
      await scan(page, 'Expanded resume evidence');
      await page.setViewportSize({ width: 390, height: 844 });
      await scan(page, 'Mobile expanded resume evidence');
      await page.setViewportSize({ width: 1440, height: 900 });
    }
  }
  await page.getByRole('button', { name: 'Find best combination' }).click();
  await page.getByRole('heading', { name: 'Compare learning budgets' }).waitFor();
  await scan(page, 'Learning budget comparison');
  await page.setViewportSize({ width: 390, height: 844 });
  await scan(page, 'Mobile learning budget comparison');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await scan(page, 'Mobile navigation');
  await page.getByRole('button', { name: 'Job explorer', exact: true }).click();
  await page.locator('.job-row').first().click();
  await scan(page, 'Mobile job details');
  const proofPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await setReferenceTime(proofPage);
  const reference = process.env.TEST_REFERENCE_TIME || new Date().toISOString();
  await proofPage.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Accessibility sample', country: 'India', skills: ['React'], bullets: [], isSample: true
  })));
  await proofPage.route('**/assets/jobs-*.json', route => route.fulfill({ json: {
    generatedAt: reference, sourceStatus: [], jobs: [{ id: 'proof', title: 'Example engineer',
      company: 'Example company', source: 'Fixture', url: 'https://example.com/jobs/proof',
      location: 'India', feedState: 'seen', lastSeenAt: reference, skills: ['React', 'SQL'],
      skillEvidence: { React: 'required', SQL: 'required' } }]
  } }));
  await proofPage.goto(url.replace(/#.*$/, '') + '#decision', { waitUntil: 'networkidle' });
  const proof = proofPage.getByRole('region', { name: 'Why this plan changes coverage' });
  await proof.getByRole('link', { name: /Open original listing/ }).waitFor();
  await scan(proofPage, 'Mobile plan explanation with listing');
  await proofPage.keyboard.press('Tab');
  await proofPage.close();
  const report = { generatedAt: new Date().toISOString(), tool: 'axe-core',
    limitations: 'Automated checks cover selected rendered states only. Manual assistive technology testing remains necessary.',
    results };
  await writeFile(process.env.A11Y_REPORT || 'evidence/benchmarks/accessibility.json', JSON.stringify(report, null, 2) + '\n');
  for (const row of results) console.log(row.page, JSON.stringify(row.violations));
  if (results.some(row => row.violations.length)) process.exitCode = 1;
} finally { await browser.close(); }
