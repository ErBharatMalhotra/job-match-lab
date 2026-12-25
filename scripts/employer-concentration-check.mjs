import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
const base = (process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '');
const now = new Date().toISOString();
try {
  const page = await browser.newPage({ viewport:{ width:1280, height:900 } });
  await page.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name:'Test profile', country:'India', skills:[], bullets:[], isSample:false
  })));
  const jobs = ['Acme', 'ACME', 'Other', 'Confidential'].map((company, index) => ({
    id:'fixture-' + index, title:'Data analyst ' + index, company, source:'Fixture',
    url:'https://example.com/jobs/' + index, location:'India', skills:['SQL'],
    skillEvidence:{ SQL:'required' }, feedState:'seen', lastSeenAt:now
  }));
  await page.route('**/assets/jobs-*.json', route => route.fulfill({
    json:{ generatedAt:now, sourceStatus:[], jobs }
  }));
  await page.goto(base + '#decision', { waitUntil:'networkidle' });
  const section = page.getByRole('region', { name:'Employer concentration' });
  await expect(section).toContainText('3 additional listings contain 2 distinct employer names');
  await expect(section).toContainText('1 of 3');
  await expect(section).toContainText('1 listing has no usable employer name');
  await section.getByText('Inspect employer counts and alternatives').click();
  await expect(section.getByRole('link', { name:'Data analyst 0' })).toHaveAttribute('href', 'https://example.com/jobs/0');
  await expect(section).toContainText('Frequency first');
  await page.setViewportSize({ width:390, height:844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  console.log('Employer concentration, unknown names, linked evidence and mobile width passed.');
} finally { await browser.close(); }
