import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
const base = (process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '');
try {
  const page = await browser.newPage();
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  // Keep the workflow test independent of daily feed changes.
  await page.route('**/jobs-*.json', route => route.fulfill({ json:{ generatedAt:new Date().toISOString(), sourceStatus:[], jobs:[{
    id:'fixture:sql', source:'Fixture', sourceKey:'fixture', title:'Data analyst', company:'Example',
    location:'India', url:'https://example.com/jobs/sql', skills:['SQL'], skillEvidence:{ SQL:'required' },
    lastSeenAt:new Date().toISOString(), feedState:'seen', field:'Technology'
  }] } }));
  await page.goto(base + '#practice', { waitUntil:'networkidle' });
  await page.locator('.practice-card').filter({ has:page.getByRole('heading', { name:'Amazon-inspired' }) })
    .getByRole('button', { name:'Start practice' }).click();
  for (let i = 0; i < 5; i++) {
    if ((await page.locator('.practice-session .eyebrow').innerText()) === 'Algorithms') break;
    await page.getByRole('button', { name:'Next question' }).click();
  }
  await page.getByLabel('A sorted array with linear search').check();
  await page.getByRole('button', { name:'Finish practice' }).click();
  await page.getByRole('button', { name:'Confirm finish' }).click();
  await page.getByRole('button', { name:'Practice Preserve unique IDs' }).click();
  assert.equal(await page.getByRole('combobox', { name:'Exercise' }).inputValue(), 'unique-ids');
  await page.getByRole('button', { name:'Back to practice packs' }).click();
  await page.getByRole('button', { name:'Back to practice packs' }).click();
  await page.getByRole('button', { name:'Open code & SQL lab' }).click();
  await page.getByRole('combobox', { name:'Exercise' }).selectOption('ticket-counts');
  await page.getByLabel('Code editor').fill('SELECT owner, COUNT(*) FROM tickets GROUP BY owner ORDER BY owner;');
  await page.getByRole('button', { name:'Run tests' }).click();
  await page.getByText('2 / 2 checks passed').waitFor({ timeout:15000 });
  await page.getByRole('button', { name:'Simulate SQL in jobs' }).click();
  await page.getByRole('heading', { name:'Skill simulator' }).waitFor();
  assert.equal(await page.getByRole('button', { name:'✓ SQL', exact:true }).getAttribute('aria-pressed'), 'true');
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('jml-profile')));
  assert.equal(profile.skills.includes('SQL'), false);
  await page.getByRole('button', { name:'Review in ATS' }).first().click();
  await page.getByRole('heading', { name:'ATS checker' }).waitFor();
  assert.equal(await page.getByRole('button', { name:'Analyze resume' }).isDisabled(), true);
  await page.getByRole('button', { name:'Use profile draft' }).click();
  await page.getByRole('button', { name:'Analyze resume' }).click();
  await page.getByRole('heading', { name:'Coverage review' }).waitFor();
  await page.goto(base + '#practice');
  await page.getByRole('button', { name:'Simulate SQL', exact:true }).waitFor();
  await page.getByRole('button', { name:'Open code & SQL lab' }).click();
  await page.getByRole('combobox', { name:'Exercise' }).selectOption('unique-ids');
  await page.getByLabel('Code editor').fill('function solution(ids) { return [...new Set(ids)]; }');
  await page.getByRole('button', { name:'Run tests' }).click();
  await page.getByText('3 / 3 checks passed').waitFor({ timeout:15000 });
  await page.getByRole('button', { name:'Simulate JavaScript in jobs' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('Local SQL practice → hypothetical simulation → targeted ATS passed.');
} finally { await browser.close(); }
