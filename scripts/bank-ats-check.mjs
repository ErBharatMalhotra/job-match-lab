import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import axe from 'axe-core';
const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
const base = (process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '');
try {
  const page = await browser.newPage({ viewport:{ width:1280, height:900 } });
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + '#ats', { waitUntil:'networkidle' });
  await page.getByLabel('Resume text').fill('Experience\nBuilt Python tools\nSkills\nPython');
  await page.getByLabel('Job description').fill('Required skills:\nPython\nSQL\nPreferred skills:\nDocker');
  await page.getByRole('button', { name:'Analyze resume' }).click();
  await page.getByText('Current · 38%').waitFor();
  const sql = page.locator('.practice-history').filter({ hasText:'SQL · required' });
  assert.equal(await sql.getByRole('button', { name:'Add to draft' }).isDisabled(), true);
  await sql.getByLabel('I have this skill').check();
  await sql.getByRole('button', { name:'Add to draft' }).click();
  await page.getByText('Current · 75%').waitFor();
  await page.getByRole('button', { name:'Apply wording' }).click();
  assert.match(await page.getByLabel('Resume text').inputValue(), /Developed Python tools/);
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly:{ type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] }
  })).violations.map(v => v.id));
  assert.deepEqual(violations, []);
  await page.getByLabel('Import PDF, DOCX or TXT').setInputFiles({
    name:'synthetic.txt', mimeType:'text/plain', buffer:Buffer.from('Experience\nBuilt SQL reports\nSkills\nSQL')
  });
  await page.getByText('Resume read locally. Review the extracted text.').waitFor();
  assert.match(await page.getByLabel('Resume text').inputValue(), /SQL reports/);
  await page.getByLabel('Resume text').fill('No experience with Python\nBuilt SQL reports');
  await page.getByRole('button', { name:'Analyze resume' }).click();
  const python = page.locator('.practice-history').filter({ hasText:'Python · required' });
  await python.getByText(/excluded from coverage/).waitFor();
  await page.getByText('Current · 38%').waitFor();
  await python.getByLabel('I have this skill').check();
  await python.getByRole('button', { name:'Add to draft' }).click();
  await page.getByText('Current · 75%').waitFor();
  await page.getByLabel('Resume text').fill('Experience\nBuilt tools');
  await page.getByLabel('Job description').fill('Required skills:\nGo programming\nSpring framework');
  await page.getByRole('button', { name:'Analyze resume' }).click();
  for (const skill of ['Go', 'Spring']) {
    const row = page.locator('.practice-history').filter({ hasText:skill + ' · required' });
    await row.getByLabel('I have this skill').check();
    await row.getByRole('button', { name:'Add to draft' }).click();
    assert.equal(await row.getByRole('button', { name:'Add to draft' }).count(), 0);
  }
  await page.getByText('Current · 100%').waitFor();
  await page.goto(base + '#practice');
  await page.getByRole('button', { name:'Explore question bank' }).click();
  await page.getByText('1450 matching exercises').waitFor();
  await page.getByRole('combobox', { name:/Category/ }).selectOption('Aptitude');
  await page.getByText('300 matching exercises').waitFor();
  await page.getByRole('combobox', { name:/Mock length/ }).selectOption('5');
  await page.getByRole('button', { name:'Start randomized mock' }).click();
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name:'Next question' }).click();
  await page.getByRole('button', { name:'Finish session' }).click();
  await page.getByRole('button', { name:'Confirm finish' }).click();
  await page.getByRole('heading', { name:'Session review' }).waitFor();
  await page.reload({ waitUntil:'networkidle' });
  await page.getByRole('button', { name:'Explore question bank' }).click();
  await page.getByRole('button', { name:'Review session' }).click();
  await page.getByRole('heading', { name:'Session review' }).waitFor();
  await page.getByRole('button', { name:'Browse bank' }).click();
  await page.getByRole('combobox', { name:/Category/ }).selectOption('Coding & SQL');
  await page.getByRole('button', { name:'Open lab' }).first().click();
  await page.getByRole('combobox', { name:/Exercise/ }).selectOption('sql-filter-0');
  await page.getByLabel('Code editor').fill('SELECT id, amount FROM records WHERE amount >= 20 ORDER BY id;');
  await page.getByRole('button', { name:'Run tests' }).click();
  await page.getByText('2 / 2 checks passed').waitFor({ timeout:15000 });
  await page.getByRole('button', { name:'Back to question bank' }).click();
  await page.setViewportSize({ width:390, height:844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(errors, []);
  console.log('ATS import, confirmed edits, 1,450 bank, mock persistence and executable lab passed.');
} finally { await browser.close(); }
