import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
try {
  for (const viewport of [{ width:1440, height:900 }, { width:390, height:844 }]) {
    const page = await browser.newPage({ viewport });
    const timestamp = new Date().toISOString();
    const jobs = ['Alpha','Beta','Gamma','Delta'].map((company, i) => ({ id:'fixture:' + i,
      title:'Data Analyst ' + company, company, source:'Fixture', url:'https://example.com/' + i,
      location:'India', field:'Technology', skills:['SQL','Python'], skillEvidence:{ SQL:'required', Python:'required' },
      lastSeenAt:timestamp, feedState:'seen' }));
    await page.route('**/assets/jobs-*.json', route => route.fulfill({ json:{ jobs, sourceStatus:[], generatedAt:timestamp } }));
    await page.addInitScript(() => {
      if (!localStorage.getItem('jml-profile')) localStorage.setItem('jml-profile', JSON.stringify({
        name:'Test profile', country:'India', field:'Technology', skills:['SQL'], bullets:['Built SQL reports.'], isSample:false
      }));
    });
    const url = (process.env.APP_URL || 'http://127.0.0.1:4387/').replace(/#.*$/, '');
    await page.goto(url + '#start', { waitUntil:'networkidle' });
    const plan = page.getByRole('region', { name:'Your next 30 minutes' });
    await plan.waitFor();
    assert.equal(await plan.getByRole('button', { name:'Review listing' }).count(), 3);
    await plan.getByRole('button', { name:'Mark reviewed' }).first().click();
    await plan.getByText('1 of 3 reviews done', { exact:false }).waitFor();
    await plan.getByLabel('Your practice work').fill('A query using fictional orders.');
    await plan.getByRole('button', { name:'Mark practice done' }).click();
    const download = page.waitForEvent('download');
    await plan.getByRole('button', { name:'Export practice sample' }).click();
    assert.equal((await download).suggestedFilename(), 'practice-sample.txt');
    await page.reload({ waitUntil:'networkidle' });
    await plan.getByText('1 of 3 reviews done', { exact:false }).waitFor();
    assert.equal(await plan.getByLabel('Your practice work').inputValue(), 'A query using fictional orders.');
    await plan.getByText('Use reviewed work in my resume').click();
    await plan.getByLabel('Resume summary', { exact:false }).fill('Validated invoice amounts and reported invalid rows using Python.');
    const add = plan.getByRole('button', { name:'Add reviewed sample to resume' });
    assert.equal(await add.isEnabled(), false);
    await plan.getByLabel('I completed and reviewed this work against the checklist.').check();
    await add.click();
    await page.getByRole('heading', { name:'Resume studio', exact:false }).waitFor();
    await page.locator('.paper p').filter({ hasText:'• Self-directed practice · Python:' }).waitFor();
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('jml-profile')).skills), ['SQL']);
    await page.goto(url + '#start', { waitUntil:'networkidle' });
    await plan.getByRole('button', { name:'Review listing' }).first().click();
    await page.locator('.detail').waitFor();
    await page.goto(url + '#start', { waitUntil:'networkidle' });
    await plan.getByRole('button', { name:'Review resume for role' }).first().click();
    await page.getByRole('heading', { name:'Resume studio', exact:false }).waitFor();
    await page.close();
  }
  console.log('Daily plan desktop and mobile workflows passed with isolated fixture data.');
} finally { await browser.close(); }
