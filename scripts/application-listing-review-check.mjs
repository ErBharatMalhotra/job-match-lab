import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import axe from 'axe-core';
import { createApplication } from '../src/lib/application-activity.js';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
const now = new Date().toISOString();
const old = { id:'board:1', source:'Board', title:'Analyst', company:'Example', location:'India',
  url:'https://example.com/job', skills:['SQL'], skillEvidence:{ SQL:'required' },
  descriptionHash:'old', feedState:'seen', lastSeenAt:now };
const current = { ...old, skills:['SQL','Python'], skillEvidence:{ SQL:'required', Python:'required' }, descriptionHash:'new' };
const saved = { ...createApplication(old), status:'Applied' };
try {
  const page = await browser.newPage();
  await page.addInitScript(value => {
    localStorage.setItem('jml-saved', JSON.stringify(value));
    localStorage.setItem('jml-profile', JSON.stringify({ name:'Example Person', country:'India',
      headline:'Analyst', contact:'', education:'', skills:['SQL'], bullets:['Current SQL work'], isSample:false }));
    localStorage.setItem('jml-versions', JSON.stringify({ 'board:1':{
      sourceBullets:['Current SQL work'], selected:[0], overrides:{}
    } }));
  }, { [old.id]:saved });
  await page.route('**/assets/jobs-*.json', route => route.fulfill({ json:{ generatedAt:now, jobs:[current], sourceStatus:[] } }));
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '') + '#discover', { waitUntil:'networkidle' });
  await page.getByRole('button', { name:'Open application kit' }).click();
  await page.getByRole('heading', { name:'Application kit' }).waitFor();
  const beforeReview = await page.evaluate(id => JSON.parse(localStorage.getItem('jml-saved'))[id], old.id);
  assert.equal(beforeReview.job.descriptionHash, 'old', 'Opening a kit must not adopt changed listing data');
  assert.equal(beforeReview.activity.some(event => event.type === 'listing'), false);
  await page.getByRole('button', { name:'Applications', exact:true }).click();
  await page.getByRole('button', { name:'Listing changes · 1' }).click();
  await page.getByText('Review listing update', { exact:true }).click();
  await page.getByText('Added skill mentions · Python').waitFor();
  await page.getByRole('button', { name:'Save reviewed listing snapshot' }).click();
  await page.getByRole('status').filter({ hasText:'Reviewed listing snapshot saved.' }).waitFor();
  const result = await page.evaluate(id => JSON.parse(localStorage.getItem('jml-saved'))[id], old.id);
  assert.equal(result.status, 'Applied');
  assert.deepEqual(result.job.skills, ['SQL','Python']);
  assert.equal(result.activity.at(-1).type, 'listing');
  await page.getByRole('button', { name:'Listing changes · 0' }).click();
  if (!(await page.locator('[data-queue-section="listing"]').evaluate(el => el.open)))
    await page.getByText('Review listing update', { exact:true }).click();
  await page.getByText('No changes to comparable indexed fields were detected.').waitFor();
  await page.getByText('Submitted materials', { exact:true }).click();
  await page.addScriptTag({ content:axe.source });
  const violations = await page.evaluate(async () => (await window.axe.run(
    document.querySelector('[aria-label="Submitted materials"]'))).violations.map(v => v.id));
  assert.deepEqual(violations, []);
  await page.getByLabel('Submitted resume text').fill('Example submitted resume');
  await page.getByLabel('Submitted letter text (optional)').fill('Example letter');
  await page.getByLabel('I confirm these are the materials I sent.').check();
  await page.getByRole('button', { name:'Save submission receipt' }).click();
  await page.getByRole('status').filter({ hasText:'Submission receipt saved locally.' }).waitFor();
  const receipt = await page.evaluate(id => JSON.parse(localStorage.getItem('jml-saved'))[id].submissions[0], old.id);
  assert.equal(receipt.resume, 'Example submitted resume');
  assert.equal(receipt.letter, 'Example letter');
  await page.getByText(/^Receipt ·/).click();
  await page.getByRole('button', { name:'Compare with current saved resume' }).click();
  await page.getByRole('region', { name:'Resume text comparison' }).waitFor();
  await page.getByText('Current line 5 · added').waitFor();
  await page.getByText('Submitted line 1 · removed').waitFor();
  const comparisonViolations = await page.evaluate(async () => (await window.axe.run(
    document.querySelector('[aria-label="Resume text comparison"]'))).violations.map(v => v.id));
  assert.deepEqual(comparisonViolations, []);
  await page.getByRole('button', { name:'Remove receipt' }).click();
  await page.getByRole('button', { name:'Confirm removal' }).click();
  await page.getByRole('status').filter({ hasText:'Receipt removed.' }).waitFor();
  console.log('Saved listing comparison, adoption and private submission receipts passed.');
} finally { await browser.close(); }
