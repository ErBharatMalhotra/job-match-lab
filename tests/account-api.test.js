import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';
import { handleAccountRequest, verifyOidcToken, cleanProfile } from '../server/account-api.js';

const schema = readFileSync(new URL('../migrations/0001_accounts.sql', import.meta.url), 'utf8');
const authTimeSchema = readFileSync(new URL('../migrations/0002_session_auth_time.sql', import.meta.url), 'utf8');
const origin = 'https://app.example';
function database() {
  const db = new DatabaseSync(':memory:');
  db.exec(schema);
  db.exec(authTimeSchema);
  const prepare = sql => {
    let args = [];
    const statement = {
      bind(...values) { args = values; return statement; },
      first() { return Promise.resolve(db.prepare(sql).get(...args) || null); },
      all() { return Promise.resolve({ results: db.prepare(sql).all(...args) }); },
      run() { return Promise.resolve(db.prepare(sql).run(...args)); }
    };
    return statement;
  };
  return { db, prepare, async batch(statements) {
    db.exec('BEGIN');
    try { const results = []; for (const s of statements) results.push(await s.run()); db.exec('COMMIT'); return results; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  } };
}
let pair, jwk;
beforeAll(async () => {
  pair = await generateKeyPair('RS256');
  jwk = { ...await exportJWK(pair.publicKey), kid: 'test', alg: 'RS256', use: 'sig' };
});
let env, nonce, githubId;
beforeEach(() => {
  env = { DB: database(), AUTH_ORIGIN: origin, AUTH_RATE_SECRET: 'x'.repeat(32),
    GOOGLE_CLIENT_ID: 'google-client', GOOGLE_CLIENT_SECRET: 'test-google',
    GITHUB_CLIENT_ID: 'github-client', GITHUB_CLIENT_SECRET: 'test-github',
    LINKEDIN_CLIENT_ID: 'linkedin-client', LINKEDIN_CLIENT_SECRET: 'test-linkedin' };
  nonce = ''; githubId = 1;
  vi.stubGlobal('fetch', async (input, options = {}) => {
    const url = String(input);
    if (url.includes('github.com/login/oauth/access_token')) {
      expect(options.body.get('code_verifier')).toBeTruthy();
      return Response.json({ access_token: 'test-token-' + githubId });
    }
    if (url === 'https://api.github.com/user') return Response.json({ id: githubId, login: 'user' + githubId });
    if (url.includes('oauth2.googleapis.com/token')) {
      expect(options.body.get('code_verifier')).toBeTruthy();
      const token = await new SignJWT({ nonce, name: 'Google user' }).setProtectedHeader({ alg: 'RS256', kid: 'test' })
        .setIssuer('https://accounts.google.com').setAudience('google-client').setSubject('google-sub')
        .setIssuedAt().setExpirationTime('5m').sign(pair.privateKey);
      return Response.json({ id_token: token });
    }
    if (url.includes('googleapis.com/oauth2/v3/certs')) return Response.json({ keys: [jwk] });
    if (url === 'https://www.linkedin.com/oauth/v2/accessToken') {
      expect(options.body.get('redirect_uri')).toBe(origin + '/api/auth/linkedin/callback');
      const token = await new SignJWT({ nonce, name:'LinkedIn user' }).setProtectedHeader({ alg:'RS256', kid:'test' })
        .setIssuer('https://www.linkedin.com/oauth').setAudience('linkedin-client').setSubject('linkedin-sub')
        .setIssuedAt().setExpirationTime('5m').sign(pair.privateKey);
      return Response.json({ id_token:token });
    }
    if (url.includes('linkedin.com/oauth/openid/jwks')) return Response.json({ keys:[jwk] });
    throw new Error('Unexpected request');
  });
});
afterEach(() => { env.DB.db.close(); vi.unstubAllGlobals(); });
async function call(path, { method = 'GET', cookie, body, originHeader = origin, expected } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (cookie && method !== 'GET') {
    if (expected === undefined) {
      const identity = await handleAccountRequest(new Request(origin + '/api/account', { headers: { Cookie: cookie } }), env);
      expected = (await identity.json()).user?.id;
    }
    if (expected) headers['X-JML-Account'] = expected;
    if (path.startsWith('/api/auth/') && expected) path += '?expected_user_id=' + encodeURIComponent(expected);
  }
  if (method !== 'GET' && originHeader) headers.Origin = originHeader;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return handleAccountRequest(new Request(origin + path, { method, headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), env);
}
const getCookie = (response, name) => response.headers.getSetCookie().find(c => c.startsWith('__Host-jml-' + name + '='))?.split(';')[0];
async function begin(provider, cookie) {
  const r = await call('/api/auth/' + provider + '/start', { method: cookie ? 'POST' : 'GET', cookie });
  expect(r.status).toBe(303);
  const target = new URL(r.headers.get('Location'));
  return { state: target.searchParams.get('state'), nonce: target.searchParams.get('nonce'),
    cookie: getCookie(r, 'flow'), target };
}
async function finish(provider, flow, session) {
  nonce = flow.nonce;
  return call('/api/auth/' + provider + '/callback?code=sample&state=' + flow.state,
    { cookie: [flow.cookie, session].filter(Boolean).join('; ') });
}
async function githubLogin(id) {
  githubId = id;
  const r = await finish('github', await begin('github'));
  return getCookie(r, 'session');
}

describe('private accounts', () => {
  it('rejects stale or missing account identities before changing the active session', async () => {
    const a = await githubLogin(1), b = await githubLogin(2);
    const aId = (await (await call('/api/account', { cookie: a })).json()).user.id;
    for (const [path, method, body] of [
      ['/api/account/profile', 'PUT', { name: 'A', country: 'India', skills: [] }],
      ['/api/account/delete', 'POST', { confirm: 'DELETE' }],
      ['/api/account/logout', 'POST', undefined]
    ]) {
      expect((await call(path, { method, cookie: b, body, expected: aId })).status).toBe(409);
      expect((await call(path, { method, cookie: b, body, expected: null })).status).toBe(409);
    }
    const link = await call('/api/auth/google/start', { method: 'POST', cookie: b, expected: aId });
    expect(link.headers.get('Location')).toContain('auth=account_changed');
    const current = (await (await call('/api/account', { cookie: b })).json());
    expect(current.user).toBeTruthy();
    expect(current.profile).toBeNull();
    expect(current.linked).toEqual(['github']);
  });
  it('completes a signed LinkedIn OIDC callback and rejects replay', async () => {
    const flow = await begin('linkedin');
    expect(flow.target.searchParams.get('scope')).toBe('openid profile');
    const result = await finish('linkedin', flow);
    const session = getCookie(result, 'session');
    expect(session).toBeTruthy();
    expect((await (await call('/api/account', { cookie:session })).json()).user.name).toBe('LinkedIn user');
    expect(getCookie(await finish('linkedin', flow), 'session')).toBeUndefined();
  });
  it('fails closed when configuration is missing or the origin is wrong', async () => {
    const r = await handleAccountRequest(new Request(origin + '/api/auth/google/start'), {});
    expect(r.status).toBe(503);
    expect((await call('/api/account/profile', { method: 'PUT', body: {}, originHeader: 'https://evil.example' })).status).toBe(403);
    expect((await call('/api/account/profile', { method: 'PUT', body: {} })).status).toBe(401);
  });
  it('uses one-time state, PKCE and a secure session cookie', async () => {
    const flow = await begin('github');
    expect(flow.target.searchParams.get('code_challenge_method')).toBe('S256');
    expect(flow.cookie).toContain('__Host-jml-flow=');
    const result = await finish('github', flow);
    const session = getCookie(result, 'session');
    expect(session).toBeTruthy();
    expect(result.headers.getSetCookie().join(' ')).toContain('Secure');
    expect(result.headers.getSetCookie().join(' ')).toContain('HttpOnly');
    expect((await (await call('/api/account', { cookie: session })).json()).user.name).toBe('user1');
    const replay = await finish('github', flow);
    expect(getCookie(replay, 'session')).toBeUndefined();
  });
  it('rejects mismatched state and limits repeated starts', async () => {
    const flow = await begin('github');
    const bad = await call('/api/auth/github/callback?code=x&state=wrong', { cookie: flow.cookie });
    expect(bad.headers.get('Location')).toContain('auth=invalid');
    for (let i = 0; i < 19; i++) await call('/api/auth/github/start');
    expect((await call('/api/auth/github/start')).status).toBe(429);
  });
  it('isolates profiles and filters private fields', async () => {
    const a = await githubLogin(1), b = await githubLogin(2);
    const save = await call('/api/account/profile', { method: 'PUT', cookie: a,
      body: { name: 'A', country: 'India', skills: ['Python', 'invented'], bullets: ['private'], contact: 'private' } });
    expect(await save.json()).toEqual({ profile: { name: 'A', country: 'India', skills: ['Python'] } });
    expect((await (await call('/api/account', { cookie: b })).json()).profile).toBeNull();
    expect((await (await call('/api/account', { cookie: a })).json()).profile.name).toBe('A');
    expect(cleanProfile({ name: '', country: 'India', skills: [] })).toBeNull();
  });
  it('links a verified OIDC identity only to the initiating signed-in account', async () => {
    const session = await githubLogin(1);
    const flow = await begin('google', session);
    const result = await finish('google', flow, session);
    expect(result.headers.get('Location')).toContain('auth=linked');
    const data = await (await call('/api/account', { cookie: session })).json();
    expect(data.linked.sort()).toEqual(['github', 'google']);
    const login = await finish('google', await begin('google'));
    const googleSession = getCookie(login, 'session');
    expect((await (await call('/api/account', { cookie: googleSession })).json()).user.id).toBe(data.user.id);
    const stolen = await begin('google', session);
    expect((await finish('google', stolen)).headers.get('Location')).toContain('auth=invalid');
  });
  it('does not merge an identity already owned by another account', async () => {
    const a = await githubLogin(1);
    await githubLogin(2);
    githubId = 2;
    const flow = await begin('github', a);
    expect((await finish('github', flow, a)).headers.get('Location')).toContain('link_conflict');
    expect((await (await call('/api/account', { cookie: a })).json()).linked).toEqual(['github']);
  });
  it('requires confirmation and revokes all sessions on deletion', async () => {
    const a = await githubLogin(1), another = await githubLogin(1);
    expect((await call('/api/account/delete', { method: 'POST', cookie: a, body: {} })).status).toBe(400);
    expect((await call('/api/account/delete', { method: 'POST', cookie: a, body: { confirm: 'DELETE' } })).status).toBe(200);
    expect((await (await call('/api/account', { cookie: another })).json()).user).toBeNull();
    expect((await (await call('/api/account', { cookie: a })).json()).user).toBeNull();
  });
  it('requires a recent sign-in for identity linking and deletion', async () => {
    const a = await githubLogin(1);
    env.DB.db.exec('UPDATE sessions SET authenticated_at = 0');
    const link = await call('/api/auth/google/start', { method: 'POST', cookie: a });
    expect(link.headers.get('Location')).toContain('auth=reauth');
    const deletion = await call('/api/account/delete', { method: 'POST', cookie: a, body: { confirm: 'DELETE' } });
    expect(deletion.status).toBe(403);
    expect(await deletion.json()).toEqual({ error: 'reauth_required' });
  });
  it('revokes the current session on sign-out and rejects oversized profile data', async () => {
    const a = await githubLogin(1);
    const large = await call('/api/account/profile', { method: 'PUT', cookie: a,
      body: { name: 'A'.repeat(17000), country: 'India', skills: [] } });
    expect(large.status).toBe(400);
    expect((await call('/api/account/logout', { method: 'POST', cookie: a })).status).toBe(200);
    expect((await (await call('/api/account', { cookie: a })).json()).user).toBeNull();
  });
  it('verifies OIDC issuer, audience, nonce and signature', async () => {
    const make = (aud, n) => new SignJWT({ nonce: n, name: 'Test' }).setProtectedHeader({ alg: 'RS256' })
      .setIssuer('https://www.linkedin.com/oauth').setAudience(aud).setSubject('subject')
      .setIssuedAt().setExpirationTime('5m').sign(pair.privateKey);
    const token = await make('client', 'nonce');
    expect(await verifyOidcToken(token, 'linkedin', 'client', 'nonce', pair.publicKey)).toEqual({ subject: 'subject', name: 'Test' });
    await expect(verifyOidcToken(token, 'linkedin', 'other', 'nonce', pair.publicKey)).rejects.toThrow();
    await expect(verifyOidcToken(token, 'linkedin', 'client', 'other', pair.publicKey)).rejects.toThrow();
    await expect(verifyOidcToken(token, 'google', 'client', 'nonce', pair.publicKey)).rejects.toThrow();
    const other = await generateKeyPair('RS256');
    await expect(verifyOidcToken(token, 'linkedin', 'client', 'nonce', other.publicKey)).rejects.toThrow();
  });
});
