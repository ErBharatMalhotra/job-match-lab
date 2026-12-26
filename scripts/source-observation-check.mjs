import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const base = (process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '');
const now = new Date(process.env.TEST_REFERENCE_TIME || '2026-12-23T14:19:47.211Z');
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.clock.install({ time: now });
  await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name: 'Source observation sample', country: 'India', skills: ['SQL'], bullets: [], isSample: true
  })));
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json: {
    generatedAt: now.toISOString(), sourceStatus: [], jobs: [
      { id: 'recent-provider', title: 'Agency Partner Manager-Midwest Region', company: 'Lemonade',
        source: 'Recent source', url: 'https://example.com/recent', location: 'Worldwide',
        field: 'Sales & Business Development', skills: ['SQL', 'Python'], skillEvidence: { SQL: 'required', Python:'required' },
        feedState: 'seen', lastSeenAt: new Date(now.getTime() - 60 * 60_000).toISOString() },
      { id: 'unavailable-provider', title: 'Agency Partner Manager-Midwest Region', company: 'Lemonade',
        source: 'Unavailable source', url: 'https://example.com/unavailable', location: 'Worldwide',
        field: 'Sales & Business Development', skills: ['Python'], skillEvidence: { Python: 'preferred' },
        feedState: 'source_unavailable', lastSeenAt: new Date(now.getTime() - 24 * 60 * 60_000).toISOString() }
    ]
  } }));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + '#discover', { waitUntil: 'networkidle' });
  const search = page.getByLabel('Search title, company or skill');
  await search.fill('SQL partner manager');
  await page.locator('.job-row').first().waitFor();
  await page.getByRole('button', { name:'Save search' }).click();
  await page.getByText(/Search saved/).waitFor();
  await search.fill('manager SQL partner');
  await page.getByRole('button', { name:'Save search' }).click();
  await page.getByText('This search is already saved.').waitFor();
  await search.fill('SQL missingword');
  await page.getByText('0 results').waitFor();
  await search.fill('');
  await page.getByLabel('Source filter').selectOption('Unavailable source');
  await expect(page.locator('.job-row')).toHaveCount(0);
  await page.getByLabel('Include older or unverified listings').check();
  await expect(page.locator('.job-row')).toHaveCount(1);
  const result = page.locator('.job-row').first();
  assert.match(await result.textContent(), /Unavailable source/);
  assert.match(await result.textContent(), /Source check failed/);
  await result.click();
  const detail = page.getByLabel('Job details');
  const conflicts = detail.getByRole('region', { name:'Source requirement disagreements' });
  await expect(conflicts).toContainText('Python');
  await expect(conflicts).toContainText('required');
  await expect(conflicts).toContainText('preferred');
  const otherSources = page.locator('.detail-section').filter({
    has: page.getByRole('heading', { name: 'Other sources for this role' })
  });
  await otherSources.getByRole('link', { name:'Recent source' }).waitFor();
  const selectedFreshness = detail.locator('.detail-section').filter({
    has: page.getByRole('heading', { name: 'Listing freshness' })
  });
  assert.match(await selectedFreshness.textContent(), /Source check failed/);
  assert.equal(await detail.getByRole('link', { name: /View source/ }).getAttribute('href'),
    'https://example.com/unavailable');
  assert.match(await detail.locator('.detail-section').filter({
    has: page.getByRole('heading', { name: 'Skill breakdown' })
  }).textContent(), /Unavailable source/);
  await page.getByLabel('Source filter').selectOption('Recent source');
  const recentResult = page.locator('.job-row').first();
  await recentResult.click();
  const recentDetail = page.getByLabel('Job details');
  const recentFreshness = recentDetail.locator('.detail-section').filter({
    has: page.getByRole('heading', { name: 'Listing freshness' })
  });
  assert.match(await recentFreshness.textContent(), /Recently observed/);
  assert.equal(await recentDetail.getByRole('link', { name: /View source/ }).getAttribute('href'),
    'https://example.com/recent');
  const alternateObservation = recentDetail.locator('.detail-section').filter({
    has: page.getByRole('heading', { name: 'Other sources for this role' })
  });
  assert.match(await alternateObservation.textContent(), /Unavailable source.*Source check failed/s);
  const inspect = recentDetail.getByLabel('Inspect source evidence');
  await inspect.selectOption('Unavailable source');
  await expect(recentDetail.getByRole('link', { name:/View source/ })).toHaveAttribute('href', 'https://example.com/unavailable');
  const breakdown = recentDetail.locator('.detail-section').filter({ has:page.getByRole('heading', { name:'Skill breakdown' }) });
  await expect(breakdown.getByText('Python', { exact:true }).first()).toBeVisible();
  await expect(breakdown.getByText('SQL', { exact:true })).toHaveCount(0);
  assert.equal(await page.getByLabel('Source filter').inputValue(), 'Recent source');
  await recentDetail.getByRole('button', { name:'Save application' }).click();
  await expect.poll(async () => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('jml-saved') || '{}'))
    .map(entry => entry.job?.source))).toContain('Unavailable source');
  await recentDetail.getByRole('button', { name:'Unsave application' }).click();
  await inspect.selectOption('Recent source');
  await expect(recentDetail.getByRole('link', { name:/View source/ })).toHaveAttribute('href', 'https://example.com/recent');
  assert.deepEqual(errors, []);
  const skillsPage = await browser.newPage();
  await skillsPage.clock.install({ time: now });
  const skillJobs = [
    ['java', 'Java developer', ['Java']], ['javascript', 'JavaScript developer', ['JavaScript']],
    ['postgres', 'Database engineer', ['PostgreSQL']], ['sql', 'SQL engineer', ['SQL']]
  ].map(([id, title, skills]) => ({ id, title, skills, company:'Example', source:'Fixture',
    url:'https://example.com/' + id, location:'Worldwide', feedState:'seen', lastSeenAt:now.toISOString() }));
  await skillsPage.route('**/assets/jobs-*.json', route => route.fulfill({
    json: { generatedAt:now.toISOString(), sourceStatus:[], jobs:skillJobs }
  }));
  await skillsPage.goto((base).replace(/#.*$/, '') + '#discover', { waitUntil:'networkidle' });
  const skillSearch = skillsPage.getByLabel('Search title, company or skill');
  await skillSearch.fill('Java');
  await skillsPage.locator('.job-row').filter({ hasText:'Java developer' }).waitFor();
  await expect(skillsPage.locator('.job-row')).toHaveCount(1);
  assert.match(await skillsPage.locator('.job-row').innerText(), /Java developer/);
  await skillSearch.fill('SQL');
  await skillsPage.locator('.job-row').filter({ hasText:'SQL engineer' }).waitFor();
  await expect(skillsPage.locator('.job-row')).toHaveCount(1);
  assert.match(await skillsPage.locator('.job-row').innerText(), /SQL engineer/);
  await skillsPage.close();
  const expiryPage = await browser.newPage();
  await expiryPage.clock.install({ time: now });
  const expiryJobs = [
    ['expired', 'Expired fixture', -1000],
    ['soon', 'Expiring fixture', 30000],
    ['unknown', 'Unknown expiry fixture', null]
  ].map(([id, title, offset]) => ({
    id, title, company:'Example', source:'Fixture', url:'https://example.com/' + id,
    location:'Worldwide', skills:['SQL'], feedState:'seen', lastSeenAt:now.toISOString(),
    ...(offset === null ? {} : { expiresAt:new Date(now.getTime() + offset).toISOString() })
  }));
  await expiryPage.route('**/assets/jobs-*.json', route => route.fulfill({
    json:{ generatedAt:now.toISOString(), sourceStatus:[], jobs:expiryJobs }
  }));
  await expiryPage.goto((base).replace(/#.*$/, '') + '#discover', { waitUntil:'networkidle' });
  await expect(expiryPage.locator('.job-row')).toHaveCount(2);
  await expect(expiryPage.locator('.job-row').first()).toContainText('Set profile');
  await expect(expiryPage.getByText('Set your profile to compare confirmed skills with this listing.')).toBeVisible();
  await expect(expiryPage.getByText('Expired fixture')).toHaveCount(0);
  await expiryPage.clock.fastForward(61000);
  await expect(expiryPage.locator('.job-row')).toHaveCount(1);
  await expect(expiryPage.locator('.job-row')).toContainText('Unknown expiry fixture');
  await expiryPage.getByRole('button', { name:'Set your profile', exact:true }).click();
  const profileDialog = expiryPage.getByRole('dialog', { name:'Edit your profile' });
  await expect(profileDialog.getByRole('button', { name:'React', exact:true })).toHaveAttribute('aria-pressed', 'false');
  await profileDialog.getByLabel('Country', { exact:true }).selectOption('India');
  await profileDialog.getByLabel('Filter confirmed skills').fill('SQL');
  await profileDialog.getByRole('button', { name:'SQL', exact:true }).click();
  await profileDialog.getByRole('button', { name:'Save profile' }).click();
  await expect(expiryPage.locator('.job-row')).toContainText('100%');
  await expiryPage.close();
  const legacyPage = await browser.newPage();
  await legacyPage.clock.install({ time:now });
  await legacyPage.route('**/assets/jobs-*.json', route => route.fulfill({ json:{
    generatedAt:now.toISOString(), sourceStatus:[], jobs:[{
      id:'primary', title:'Analyst', company:'Example', source:'Primary',
      url:'https://example.com/primary', location:'India', skills:['SQL'],
      skillEvidence:{ SQL:'required' }, feedState:'seen', lastSeenAt:now.toISOString(),
      alternates:[{ id:'legacy', source:'Legacy', url:'https://example.com/legacy',
        feedState:'seen', lastSeenAt:now.toISOString() }]
    }]
  } }));
  await legacyPage.goto((base).replace(/#.*$/, '') + '#discover', { waitUntil:'networkidle' });
  await legacyPage.getByLabel('Source filter').selectOption('Legacy');
  await legacyPage.locator('.job-row').first().click();
  const legacyDetail = legacyPage.getByLabel('Job details');
  await expect(legacyDetail.getByText(/link-only metadata/)).toBeVisible();
  await expect(legacyDetail.getByRole('link', { name:/View source/ })).toHaveAttribute('href', 'https://example.com/legacy');
  await expect(legacyDetail.getByText('SQL', { exact:true })).toHaveCount(0);
  await expect(legacyDetail.getByRole('button', { name:'Review or correct signals' })).toHaveCount(0);
  await legacyPage.close();
  console.log('Source attribution, freshness and whole-word skill search remain consistent.');
} finally {
  await browser.close();
}
