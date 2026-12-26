import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { setReferenceTime } from './browser-test-clock.mjs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const url = process.env.APP_URL || 'http://127.0.0.1:4173/';
const personas = [
  { name: 'Frontend learner', country: 'India', skills: ['JavaScript', 'React', 'Git'], search: 'React' },
  { name: 'Backend developer', country: 'United States', skills: ['Python', 'SQL', 'Git'], search: 'Python' },
  { name: 'Data developer', country: 'United Kingdom', skills: ['Python', 'SQL', 'Docker'], search: 'SQL' }
];
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const results = [];
try {
  for (const persona of personas) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    await setReferenceTime(page);
    const steps = [];
    const step = async (name, fn) => {
      const start = Date.now();
      try {
        await fn();
        steps.push({ name, status: 'passed', durationMs: Date.now() - start });
        return true;
      } catch (error) {
        steps.push({ name, status: 'failed', durationMs: Date.now() - start,
          error: String(error.message).split('\n')[0].slice(0, 180) });
        return false;
      }
    };
    const ready = await step('Set confirmed profile', async () => {
      await page.goto((url).replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
      await page.locator('.profile-button').click();
      const dialog = page.getByRole('dialog', { name: 'Edit your profile' });
      await dialog.getByLabel('Display name').fill(persona.name);
      await dialog.getByLabel('Country').selectOption(persona.country);
      while (await dialog.locator('.skill-chip[aria-pressed="true"]').count())
        await dialog.locator('.skill-chip[aria-pressed="true"]').first().click();
      for (const skill of persona.skills) await dialog.getByRole('button', { name: skill, exact: true }).click();
      await dialog.getByRole('button', { name: 'Save profile' }).click();
      await dialog.waitFor({ state: 'hidden' });
    });
    let saved = false;
    if (ready) {
      saved = await step('Find a posting and save it', async () => {
        await page.getByLabel('Search title, company or skill').fill(persona.search);
        await page.locator('.job-row').first().click();
        await page.locator('.detail').getByText('Skill breakdown', { exact: true }).waitFor();
        await page.getByRole('button', { name: 'Save application' }).click();
      });
    }
    if (saved) {
      await step('Edit and save a tailored resume', async () => {
        await page.getByRole('button', { name: 'Tailor resume' }).click();
        await page.getByLabel('Confirmed experience, one bullet per line').fill(
          'Built and tested a sample feature using ' + persona.skills[0] + '.');
        await page.getByRole('button', { name: 'Update evidence' }).click();
        await page.getByText('Review wording').first().click();
        await page.getByLabel('Edit resume bullet').first().fill('Built and tested a sample software feature.');
        await page.getByRole('button', { name: 'Save tailored version' }).click();
        await page.getByRole('status').filter({ hasText: 'Version saved in this browser.' }).waitFor();
      });
      await step('Update and reload application status', async () => {
        await page.getByRole('button', { name: 'Applications', exact: true }).click();
        const status = page.locator('.mini-job select').first();
        await status.selectOption('Preparing');
        await page.reload({ waitUntil: 'networkidle' });
        await page.getByRole('button', { name: 'Applications', exact: true }).click();
        if (await page.locator('.mini-job select').first().inputValue() !== 'Preparing')
          throw new Error('Application status was not persisted');
      });
    }
    if (ready) await step('Compare learning budgets', async () => {
      await page.getByRole('button', { name: 'Skill simulator', exact: true }).click();
      await page.getByRole('button', { name: 'Find best combination' }).click();
      await page.getByRole('heading', { name: 'Compare learning budgets' }).waitFor();
    });
    results.push({ persona: persona.name, country: persona.country, steps,
      skipped: [!ready && 'All tasks after profile', ready && !saved && 'Resume and application status'].filter(Boolean) });
    await context.close();
  }
} finally { await browser.close(); }
const report = {
  generatedAt: new Date().toISOString(), target: url, method: 'Automated browser walkthrough with synthetic personas',
  limitation: 'No human participants. Timings measure automation, not human task completion or satisfaction.',
  results
};
await writeFile(process.env.WALKTHROUGH_OUTPUT || 'evidence/benchmarks/persona-walkthrough.json',
  JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(results, null, 2));
if (results.some(person => person.skipped.length || person.steps.some(step => step.status !== 'passed'))) process.exitCode = 1;
