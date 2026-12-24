import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const base = process.env.APP_URL || 'http://127.0.0.1:4173/';
const executablePath = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(existsSync);
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), headless: true });
const a = '11111111-1111-4111-8111-111111111111', b = '22222222-2222-4222-8222-222222222222';
let user = { id:a, name:'Account A' }, saved = null;
try {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    if (!localStorage.getItem('jml-profile')) localStorage.setItem('jml-profile', JSON.stringify({
      name:'Guest',country:'India',skills:['Python'],bullets:['Private guest evidence']
    }));
  });
  await page.route('**/api/account**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/account') return route.fulfill({ json:{ available:['google','github','linkedin'],
      user, profile:user ? {name:user.name,country:'India',skills:['Python']} : null,
      linked:user ? ['github'] : [] } });
    if (path === '/api/account/profile') {
      saved = route.request().postDataJSON();
      return route.fulfill({ json:{ profile:saved } });
    }
    if (path === '/api/account/logout') { user = null; return route.fulfill({ json:{ signedOut:true } }); }
    return route.fulfill({ status:404, json:{ error:'Unexpected request' } });
  });
  await page.goto(base);
  await page.locator('.profile-button b').getByText('Account A').waitFor();
  await page.getByRole('button', { name:'Account settings' }).click();
  await page.getByRole('dialog', { name:'Your account' }).waitFor();
  await page.getByRole('button', { name:'Save profile to account' }).click();
  await page.getByText('Profile settings saved to your account.').waitFor();
  assert.deepEqual(Object.keys(saved).sort(), ['country','name','skills']);
  await page.getByRole('button', { name:'Sign out', exact:true }).click();
  await page.locator('.profile-button b').getByText('Guest').waitFor();
  await page.getByRole('button', { name:'Sign in / Account' }).click();
  await page.getByRole('link', { name:'Continue with Google' }).waitFor();
  await page.getByRole('button', { name:'Close account' }).click();
  user = { id:b, name:'Account B' };
  await page.reload();
  await page.locator('.profile-button b').getByText('Account B').waitFor();
  assert.equal(await page.getByText('Private guest evidence').count(), 0);
  const keys = await page.evaluate(() => Object.keys(localStorage));
  assert(keys.some(k => k.startsWith('jml:user:' + a + ':')));
  assert(keys.some(k => k.startsWith('jml:user:' + b + ':')));
  await page.getByRole('button', { name:'Account settings' }).click();
  user = { id:a, name:'Account A' };
  await page.route('**/api/account/profile', route => {
    assert.equal(route.request().headers()['x-jml-account'], b);
    return route.fulfill({ status:409, json:{ error:'account_changed' } });
  });
  await page.getByRole('button', { name:'Save profile to account' }).click();
  await page.getByText('The signed-in account changed. Reload this page before making changes.').waitFor();
  await page.getByRole('button', { name:'Close account' }).click();
  const recovery = await browser.newPage();
  let service = 'down';
  await recovery.addInitScript(() => localStorage.setItem('jml-profile', JSON.stringify({
    name:'Guest recovery', country:'India', skills:[], bullets:[]
  })));
  await recovery.route('**/api/account', route => service === 'down'
    ? route.fulfill({ status:503, json:{ error:'Account service unavailable' } })
    : route.fulfill({ json:{ configured:true, available:['google','github','linkedin'],
      user:service === 'signed-in' ? { id:a, name:'Recovered account' } : null,
      profile:null, linked:[] } }));
  await recovery.goto(base);
  await recovery.getByRole('heading', { name:'Connect to your workspace' }).waitFor();
  assert.equal(await recovery.locator('.profile-button').count(), 0);
  await recovery.getByRole('button', { name:'Retry connection' }).click();
  await recovery.getByRole('button', { name:'Retry connection' }).waitFor();
  assert.equal(await recovery.evaluate(() => JSON.parse(localStorage.getItem('jml-profile')).name), 'Guest recovery');
  service = 'guest';
  await recovery.getByRole('button', { name:'Retry connection' }).click();
  await recovery.getByRole('button', { name:'Sign in / Account' }).click();
  await recovery.getByRole('link', { name:'Continue with Google' }).waitFor();
  await recovery.close();

  const signedRecovery = await browser.newPage();
  let restored = false;
  await signedRecovery.addInitScript(() => {
    if (!localStorage.getItem('jml-profile')) localStorage.setItem('jml-profile', JSON.stringify({
      name:'Guest preserved', country:'India', skills:[], bullets:[]
    }));
  });
  await signedRecovery.route('**/api/account', route => !restored
    ? route.fulfill({ status:503, json:{ error:'Account service unavailable' } })
    : route.fulfill({ json:{ configured:true, available:['google'], user:{ id:a, name:'Recovered account' },
      profile:null, linked:['google'] } }));
  await signedRecovery.goto(base);
  await signedRecovery.getByRole('heading', { name:'Connect to your workspace' }).waitFor();
  restored = true;
  await signedRecovery.getByRole('button', { name:'Retry connection' }).click();
  await signedRecovery.locator('.profile-button b').getByText('Recovered account').waitFor();
  assert.equal(await signedRecovery.evaluate(() => JSON.parse(localStorage.getItem('jml-profile')).name), 'Guest preserved');
  assert((await signedRecovery.evaluate(() => Object.keys(localStorage))).some(k => k.startsWith('jml:user:' + a + ':')));
  await signedRecovery.close();
  console.log('Account UI passed: private workspaces, sign-out, service recovery and identity-scoped reload.');
} finally { await browser.close(); }
