import { chromium, expect } from '@playwright/test';
import { existsSync } from 'node:fs';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const base = (process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '');
const deferred = /\/(PracticeLab|AtsChecker|ApplicationKit|WorkspaceBackup|ResumeProfileImport)-[^/]+\.js/;
try {
  const page = await browser.newPage();
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await page.goto((base).replace(/#.*$/, '') + '#discover', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Explore remote jobs' })).toBeVisible();
  expect(requests.filter(url => deferred.test(url))).toEqual([]);
  for (const [button, heading, chunk] of [
    ['Assessment practice', 'Assessment practice', 'PracticeLab'],
    ['ATS checker', 'ATS checker', 'AtsChecker'],
    ['Application kit', 'Application kit', 'ApplicationKit']
  ]) {
    await page.getByRole('button', { name: button, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    expect(requests.some(url => url.includes('/' + chunk + '-'))).toBe(true);
  }
  await page.getByRole('button', { name: /Edit profile/ }).click();
  await expect(page.getByRole('dialog', { name: 'Edit your profile' })).toBeVisible();
  await expect(page.getByText(/Import resume locally/)).toBeVisible();
  expect(requests.some(url => url.includes('/ResumeProfileImport-'))).toBe(true);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Sign in / Account' }).click();
  await expect(page.getByText('Private workspace backup', { exact: true }).first()).toBeVisible();
  expect(requests.some(url => url.includes('/WorkspaceBackup-'))).toBe(true);
  await page.close();

  const broken = await browser.newPage();
  await broken.route('**/assets/PracticeLab-*.js', route => route.abort());
  await broken.goto(base + '#practice', { waitUntil: 'networkidle' });
  await expect(broken.getByRole('alert')).toContainText('This workspace could not be loaded.');
  await expect(broken.getByRole('button', { name: 'Reload page' })).toBeVisible();
  await broken.close();
  console.log('Deferred workspace loading and failure recovery checks passed.');
} finally { await browser.close(); }

