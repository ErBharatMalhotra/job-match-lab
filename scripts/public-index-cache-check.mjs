import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless:true });
const base = (process.env.APP_URL || 'http://127.0.0.1:4173/').replace(/#.*$/, '');
const snapshot = (title, generatedAt) => ({ generatedAt, sourceStatus:[], jobs:[{
  id:'fixture', title, company:'Example', source:'Fixture', url:'https://example.com/job',
  location:'India', skills:['SQL'], skillEvidence:{ SQL:'required' }, feedState:'seen', lastSeenAt:generatedAt
}] });
const legacy = snapshot('Cached analyst', new Date(Date.now() - 60000).toISOString());
const fresh = snapshot('Fresh analyst', new Date().toISOString());
async function stored(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('job-match-lab-public-index', 1);
    request.onerror = reject;
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('snapshots', 'readonly');
      const get = tx.objectStore('snapshots').get('latest');
      get.onsuccess = () => resolve(get.result?.generatedAt || null);
      tx.oncomplete = () => db.close();
    };
  }));
}
try {
  const page = await browser.newPage();
  await page.addInitScript(value => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('jml-index-cache', JSON.stringify(value));
      sessionStorage.setItem('seeded', 'yes');
    }
  }, legacy);
  let online = false;
  await page.route('**/assets/jobs-*.json', route => online ? route.fulfill({ json:fresh }) : route.abort());
  await page.goto((base).replace(/#.*$/, '') + '#discover', { waitUntil:'networkidle' });
  await page.getByRole('heading', { name:'Cached analyst' }).waitFor();
  await page.waitForFunction(() => localStorage.getItem('jml-index-cache') === null);
  assert.equal(await stored(page), legacy.generatedAt);
  await page.getByRole('button', { name:'Save application' }).click();
  await page.waitForFunction(() => !!JSON.parse(localStorage.getItem('jml-saved') || '{}').fixture);
  await page.reload({ waitUntil:'networkidle' });
  await page.getByRole('heading', { name:'Cached analyst' }).waitFor();
  online = true;
  await page.reload({ waitUntil:'networkidle' });
  await page.getByRole('heading', { name:'Fresh analyst' }).waitFor();
  await page.waitForFunction(async expected => {
    const db = await new Promise((resolve, reject) => {
      const r = indexedDB.open('job-match-lab-public-index', 1);
      r.onsuccess = () => resolve(r.result); r.onerror = reject;
    });
    return new Promise(resolve => {
      const tx = db.transaction('snapshots', 'readonly');
      const r = tx.objectStore('snapshots').get('latest');
      r.onsuccess = () => resolve(r.result?.generatedAt === expected);
      tx.oncomplete = () => db.close();
    });
  }, fresh.generatedAt);
  assert.equal(await page.evaluate(() => localStorage.getItem('jml-index-cache')), null);
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('jml-saved')).fixture));
  await page.close();

  const blocked = await browser.newPage();
  await blocked.addInitScript(value => {
    localStorage.setItem('jml-index-cache', JSON.stringify(value));
    Object.defineProperty(window, 'indexedDB', { get() { throw new Error('Storage blocked'); } });
  }, legacy);
  await blocked.route('**/assets/jobs-*.json', route => route.abort());
  await blocked.goto((base).replace(/#.*$/, '') + '#discover', { waitUntil:'networkidle' });
  await blocked.getByRole('heading', { name:'Cached analyst' }).waitFor();
  assert.ok(await blocked.evaluate(() => localStorage.getItem('jml-index-cache')));
  await blocked.getByRole('button', { name:'Save application' }).click();
  await blocked.waitForFunction(() => !!JSON.parse(localStorage.getItem('jml-saved') || '{}').fixture);
  const noCache = await browser.newPage();
  await noCache.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { get() { throw new Error('Storage blocked'); } });
  });
  await noCache.route('**/assets/jobs-*.json', route => route.fulfill({ json:fresh }));
  await noCache.goto((base).replace(/#.*$/, '') + '#discover', { waitUntil:'networkidle' });
  await noCache.getByRole('heading', { name:'Fresh analyst' }).waitFor();
  assert.equal(await noCache.evaluate(() => localStorage.getItem('jml-index-cache')), null);
  console.log('IndexedDB migration, offline reuse, refresh, workspace isolation and blocked storage passed.');
} finally { await browser.close(); }
