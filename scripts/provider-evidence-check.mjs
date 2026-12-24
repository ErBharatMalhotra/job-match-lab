import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import axe from 'axe-core';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
const now = new Date().toISOString();
const base = { title:'Data Analyst', company:'Example', location:'India', field:'Technology',
  feedState:'seen', lastSeenAt:now };
const jobs = [
  { ...base, id:'a', source:'Feed A', url:'https://example.com/a', skills:['SQL'], skillEvidence:{ SQL:'required' }, descriptionHash:'a' },
  { ...base, id:'b', source:'Feed B', url:'https://example.com/b', skills:['Python'], skillEvidence:{ Python:'preferred' }, descriptionHash:'b' }
];
try {
  const page = await browser.newPage();
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json:{ generatedAt:now, sourceStatus:[], jobs } }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover', { waitUntil:'networkidle' });
  await page.getByLabel('Source filter').selectOption('Feed B');
  await page.getByLabel('Search title, company or skill').fill('Python');
  await page.getByText('Python · preferred · source cue', { exact:true }).waitFor();
  assert.equal(await page.getByRole('link', { name:'View source' }).getAttribute('href'), jobs[1].url);
  const review = page.getByRole('region', { name:'Review skill signals' });
  await review.getByRole('button', { name:'Review or correct signals' }).click();
  await review.getByLabel(/Python · source preferred/).selectOption('required');
  await page.getByText('Python · required · my review', { exact:true }).waitFor();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('jml-listing-reviews') || '{}').b?.labels.Python === 'required');
  const reviews = await page.evaluate(() => JSON.parse(localStorage.getItem('jml-listing-reviews')));
  assert.equal(reviews.a, undefined);
  await page.getByRole('button', { name:'Save application' }).click();
  await page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('jml-saved') || '{}')).length > 0);
  const saved = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('jml-saved')))[0].job);
  assert.equal(saved.source, 'Feed B');
  assert.equal(saved.descriptionHash, 'b');
  assert.deepEqual(saved.skillEvidence, { Python:'required' });
  await page.addScriptTag({ content:axe.source });
  assert.deepEqual(await page.evaluate(async () => (await window.axe.run(
    document.querySelector('[aria-label="Review skill signals"]'))).violations.map(v => v.id)), []);
  await page.getByRole('button', { name:'Tailor resume' }).click();
  await page.getByText('Target skills · Python. Review the source before tailoring.').waitFor();
  console.log('Provider-specific search, corrections, saved snapshot and accessibility passed.');
} finally { await browser.close(); }
