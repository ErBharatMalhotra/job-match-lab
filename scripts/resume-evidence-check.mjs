import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = process.env.TEST_REFERENCE_TIME || new Date().toISOString();
const profile = {
  name: 'Test Candidate', country: 'India', isSample: false,
  skills: ['Python', 'SQL'],
  bullets: ['Built a Python reporting service.', 'Supported a PostgreSQL migration.']
};
const job = {
  id: 'resume-evidence-job', source: 'Fixture Board', title: 'Data Analyst', company: 'Example',
  location: 'India', url: 'https://example.com/jobs/analyst',
  skills: ['Python', 'SQL', 'React', 'PostgreSQL'],
  skillEvidence: { Python: 'required', SQL: 'preferred', React: 'required', PostgreSQL: 'mentioned' },
  field: 'Technology', feedState: 'seen', lastSeenAt: now, lastCheckedAt: now
};

try {
  const page = await browser.newPage();
  await page.addInitScript(value => localStorage.setItem('jml-profile', JSON.stringify(value)), profile);
  await page.route('**/assets/jobs-*.json', route => route.fulfill({
    json: { generatedAt: now, jobs: [job], sourceStatus: [] }
  }));
  await page.goto(process.env.APP_URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await page.locator('.job-row').first().waitFor();
  await page.getByRole('button', { name: 'Tailor resume' }).click();
  await page.getByRole('heading', { name: 'Resume studio' }).waitFor();
  const evidence = page.locator('.resume-evidence-check');
  await evidence.locator('summary').click();
  assert.equal(await evidence.getByText('A recognized skill name appears in experience text').count(), 2);
  assert.equal(await evidence.getByText('Listed in skills, with no recognized experience-bullet match').count(), 1);
  assert.equal(await evidence.getByText('No recognized match in the skills list or experience bullets').count(), 1);
  assert.equal(await evidence.getByText('Built a Python reporting service.').count(), 1);
  assert.equal(await evidence.getByText('Supported a PostgreSQL migration.').count(), 1);
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('jml-profile') || '{}').skills), ['Python', 'SQL']);
  assert.match(await evidence.innerText(), /not proof of proficiency/i);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
  console.log('Resume evidence check covers literal bullet matches, skills-list-only claims, missing matches, aliases and local-only behavior.');
} finally {
  await browser.close();
}
