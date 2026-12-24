import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const now = new Date().toISOString();
const jobs = [
  { id: 'legacy-finance', title: 'Accounts Payable Specialist', company: 'Example Finance',
    url: 'https://example.com/finance', location: 'India', source: 'Fixture', field: 'Other', category: '',
    feedState: 'seen', lastSeenAt: now, skills: ['Excel'], skillEvidence: { Excel: 'required' } },
  { id: 'legacy-education', title: 'Online Adjunct Faculty - Intro to Game Development', company: 'Example Education',
    url: 'https://example.com/education', location: 'India', source: 'Fixture', field: 'Other',
    category: 'Adjunct-Faculty Game-Dev-Instructor Programming-Instructor',
    feedState: 'seen', lastSeenAt: now, skills: [], skillEvidence: {} },
  { id: 'legacy-technology', title: 'Senior Gameplay Programmer', company: 'Example Technology',
    url: 'https://example.com/technology', location: 'India', source: 'Fixture', field: 'Other',
    category: 'software_development', feedState: 'seen', lastSeenAt: now, skills: [], skillEvidence: {} },
  { id: 'legacy-source-category', title: 'Oracle Database Consultant', company: 'Example Systems',
    url: 'https://example.com/database', location: 'India', source: 'RemoteJobs.org', field: 'Other',
    category: 'Programming', feedState: 'seen', lastSeenAt: now, skills: [], skillEvidence: {} }
];

try {
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Sample profile', country: 'India', skills: [], bullets: [], isSample: true
  })));
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: {
    generatedAt: now, sourceStatus: [], jobs
  } }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  const rows = page.locator('.job-row');
  await page.getByLabel('Field filter').selectOption('Finance & Accounting');
  await page.getByRole('heading', { name: 'Job listings' }).waitFor();
  assert.equal(await rows.count(), 1);
  assert.match(await rows.first().innerText(), /Accounts Payable Specialist[\s\S]*Finance & Accounting/);
  await rows.first().click();
  await page.getByRole('heading', { name: 'Accounts Payable Specialist', level: 2 }).waitFor();
  assert.ok(await page.getByText('Finance & Accounting', { exact: true }).count());

  await page.getByLabel('Field filter').selectOption('Education');
  assert.equal(await rows.count(), 1);
  assert.match(await rows.first().innerText(), /Online Adjunct Faculty[\s\S]*Education/);
  await page.getByLabel('Field filter').selectOption('Technology');
  assert.equal(await rows.count(), 2);
  assert.match(await rows.first().innerText(), /Senior Gameplay Programmer[\s\S]*Technology/);
  assert.match(await rows.allTextContents().then(text => text.join('\n')),
    /Oracle Database Consultant[\s\S]*Technology/);
  console.log('Stored Other listings classify consistently in field filters, result cards and job details.');
} finally { await browser.close(); }
