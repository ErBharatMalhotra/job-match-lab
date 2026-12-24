import { createRemoteJWKSet, jwtVerify } from 'jose';
import { SKILLS } from '../src/lib/matching.js';

const providers = {
  google: {
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    jwks: 'https://www.googleapis.com/oauth2/v3/certs',
    scope: 'openid profile', pkce: true
  },
  github: {
    authorize: 'https://github.com/login/oauth/authorize',
    token: 'https://github.com/login/oauth/access_token',
    scope: '', pkce: true
  },
  linkedin: {
    authorize: 'https://www.linkedin.com/oauth/v2/authorization',
    token: 'https://www.linkedin.com/oauth/v2/accessToken',
    issuer: 'https://www.linkedin.com/oauth',
    jwks: 'https://www.linkedin.com/oauth/openid/jwks',
    scope: 'openid profile', pkce: false
  }
};
const keys = new Map();
const encoder = new TextEncoder();
const SESSION_SECONDS = 30 * 24 * 60 * 60;
const FLOW_SECONDS = 10 * 60;
const RECENT_AUTH_SECONDS = 15 * 60;
const recent = session => !!session && session.authenticated_at <= now() && now() - session.authenticated_at <= RECENT_AUTH_SECONDS;
const now = () => Math.floor(Date.now() / 1000);
const base64url = bytes => {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
const digest = async value => base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff' }
});
const redirect = (location, cookies = []) => {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 303, headers });
};
const originFor = env => {
  try {
    const url = new URL(env.AUTH_ORIGIN);
    if (url.pathname !== '/' || url.search || url.hash || url.username || url.password) return null;
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return null;
    return url.origin;
  } catch { return null; }
};
const cookieName = (type, origin) => (origin.startsWith('https:') ? '__Host-' : '') + 'jml-' + type;
const cookie = (type, value, age, origin) =>
  cookieName(type, origin) + '=' + value + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + age +
  (origin.startsWith('https:') ? '; Secure' : '');
function readCookie(request, type, origin) {
  const name = cookieName(type, origin) + '=';
  const values = (request.headers.get('Cookie') || '').split(';').map(s => s.trim()).filter(s => s.startsWith(name));
  if (values.length !== 1) return null;
  const value = values[0].slice(name.length);
  return /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
}
function configured(env, provider) {
  const prefix = provider.toUpperCase();
  return !!(env[prefix + '_CLIENT_ID'] && env[prefix + '_CLIENT_SECRET']);
}
function ready(env) {
  return !!(env.DB && originFor(env) && typeof env.AUTH_RATE_SECRET === 'string' && env.AUTH_RATE_SECRET.length >= 32);
}
async function sessionFor(request, env, origin) {
  const token = readCookie(request, 'session', origin);
  if (!token) return null;
  const hash = await digest(token);
  const row = await env.DB.prepare(
    'SELECT users.id, users.display_name, sessions.authenticated_at FROM sessions JOIN users ON users.id = sessions.user_id WHERE token_hash = ? AND expires_at > ?'
  ).bind(hash, now()).first();
  return row ? { ...row, hash } : null;
}
async function rateAllowed(request, env) {
  // Cloudflare sets this header at the edge. No raw IP addresses are stored.
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.AUTH_RATE_SECRET),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const ipHash = base64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(ip))));
  const bucket = Math.floor(now() / 60);
  const row = await env.DB.prepare(
    'INSERT INTO auth_rate (key, bucket, hits) VALUES (?, ?, 1) ON CONFLICT(key, bucket) DO UPDATE SET hits = hits + 1 RETURNING hits'
  ).bind(ipHash, bucket).first();
  await env.DB.prepare('DELETE FROM auth_rate WHERE bucket < ?').bind(bucket - 2).run();
  return row?.hits <= 20;
}
function sameOrigin(request, origin) {
  return request.headers.get('Origin') === origin &&
    (!request.headers.get('Sec-Fetch-Site') || request.headers.get('Sec-Fetch-Site') === 'same-origin');
}
async function smallJson(request) {
  if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json') ||
      Number(request.headers.get('Content-Length') || 0) > 16384 || !request.body) throw new Error('Invalid body');
  const reader = request.body.getReader(), chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) { await reader.cancel(); throw new Error('Body too large'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}
export function cleanProfile(value) {
  if (!value || typeof value !== 'object' || typeof value.name !== 'string' ||
      typeof value.country !== 'string' || !Array.isArray(value.skills)) return null;
  const name = value.name.trim().slice(0, 80);
  const country = value.country.trim().slice(0, 80);
  if (!name || !country) return null;
  return { name, country, skills: [...new Set(value.skills.filter(s => SKILLS.includes(s)))].slice(0, SKILLS.length) };
}
export async function verifyOidcToken(token, provider, clientId, nonce, key) {
  const config = providers[provider];
  if (!config?.jwks) throw new Error('Invalid provider');
  if (!key && !keys.has(provider)) keys.set(provider, createRemoteJWKSet(new URL(config.jwks)));
  const { payload } = await jwtVerify(token, key || keys.get(provider), {
    issuer: config.issuer, audience: clientId, algorithms: ['RS256'], requiredClaims: ['sub', 'exp', 'iat', 'nonce'],
    maxTokenAge: '10m'
  });
  if (typeof payload.sub !== 'string' || !payload.sub || payload.nonce !== nonce ||
      (payload.azp && payload.azp !== clientId) ||
      (Array.isArray(payload.aud) && payload.aud.length > 1 && payload.azp !== clientId)) throw new Error('Invalid identity');
  return { subject: payload.sub, name: typeof payload.name === 'string' ? payload.name : '' };
}
async function exchange(provider, code, flow, env, origin) {
  const p = providers[provider], prefix = provider.toUpperCase();
  const body = new URLSearchParams({
    grant_type: 'authorization_code', code, client_id: env[prefix + '_CLIENT_ID'],
    client_secret: env[prefix + '_CLIENT_SECRET'], redirect_uri: origin + '/api/auth/' + provider + '/callback'
  });
  if (p.pkce) body.set('code_verifier', flow.verifier);
  const response = await fetch(p.token, { method: 'POST', body, signal: AbortSignal.timeout(15000),
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' } });
  if (!response.ok) throw new Error('Token exchange failed');
  const tokens = await response.json();
  if (provider !== 'github') return verifyOidcToken(tokens.id_token, provider, env[prefix + '_CLIENT_ID'], flow.nonce);
  if (!tokens.access_token) throw new Error('Token missing');
  const userResponse = await fetch('https://api.github.com/user', { signal: AbortSignal.timeout(15000),
    headers: { Authorization: 'Bearer ' + tokens.access_token, Accept: 'application/vnd.github+json', 'User-Agent': 'Job-Match-Lab' } });
  if (!userResponse.ok) throw new Error('Identity unavailable');
  const user = await userResponse.json();
  if (!Number.isSafeInteger(user.id) || user.id <= 0) throw new Error('Invalid identity');
  return { subject: String(user.id), name: user.name || user.login || '' };
}
async function start(request, env, origin, provider) {
  const linking = request.method === 'POST';
  if (linking && !sameOrigin(request, origin)) return json({ error: 'Forbidden' }, 403);
  if (!linking && request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  if (!await rateAllowed(request, env)) return json({ error: 'Try again later' }, 429);
  const session = linking ? await sessionFor(request, env, origin) : null;
  if (linking && !session) return json({ error: 'Sign in required' }, 401);
  if (linking && new URL(request.url).searchParams.get('expected_user_id') !== session.id)
    return redirect('/?auth=account_changed');
  if (linking && !recent(session)) return redirect('/?auth=reauth');
  const state = random(), verifier = random(), nonce = random(), p = providers[provider];
  await env.DB.prepare('DELETE FROM oauth_flows WHERE expires_at <= ?').bind(now()).run();
  await env.DB.prepare(
    'INSERT INTO oauth_flows (state_hash, provider, verifier, nonce, link_user_id, link_session_hash, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(await digest(state), provider, verifier, nonce, session?.id || null, session?.hash || null, now() + FLOW_SECONDS).run();
  const url = new URL(p.authorize);
  url.searchParams.set('client_id', env[provider.toUpperCase() + '_CLIENT_ID']);
  url.searchParams.set('redirect_uri', origin + '/api/auth/' + provider + '/callback');
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('state', state);
  if (p.scope) url.searchParams.set('scope', p.scope);
  if (p.jwks) url.searchParams.set('nonce', nonce);
  if (p.pkce) {
    url.searchParams.set('code_challenge', await digest(verifier));
    url.searchParams.set('code_challenge_method', 'S256');
  }
  return redirect(url.href, [cookie('flow', state, FLOW_SECONDS, origin)]);
}
async function callback(request, env, origin, provider) {
  const clear = cookie('flow', '', 0, origin);
  const fail = reason => redirect('/?auth=' + reason, [clear]);
  const url = new URL(request.url), state = url.searchParams.get('state'), code = url.searchParams.get('code');
  if (!state || state !== readCookie(request, 'flow', origin)) return fail('invalid');
  // Consume once even if the user cancels or the exchange fails.
  const flow = await env.DB.prepare(
    'DELETE FROM oauth_flows WHERE state_hash = ? AND provider = ? AND expires_at > ? RETURNING *'
  ).bind(await digest(state), provider, now()).first();
  if (!flow || !code || url.searchParams.has('error')) return fail('cancelled');
  try {
    const session = flow.link_user_id ? await sessionFor(request, env, origin) : null;
    if (flow.link_user_id && (!session || session.id !== flow.link_user_id || session.hash !== flow.link_session_hash))
      return fail('invalid');
    const identity = await exchange(provider, code, flow, env, origin);
    if (flow.link_user_id) {
      const current = await sessionFor(request, env, origin);
      if (!current || current.id !== flow.link_user_id || current.hash !== flow.link_session_hash) return fail('invalid');
      if (!recent(current)) return fail('reauth');
    }
    const existing = await env.DB.prepare('SELECT user_id FROM identities WHERE provider = ? AND subject = ?')
      .bind(provider, identity.subject).first();
    if (flow.link_user_id) {
      if (existing && existing.user_id !== session.id) return fail('link_conflict');
      if (!existing) {
        try {
          await env.DB.prepare('INSERT INTO identities (provider, subject, user_id) VALUES (?, ?, ?)')
            .bind(provider, identity.subject, session.id).run();
        } catch { return fail('link_conflict'); }
      }
      return redirect('/?auth=linked', [clear]);
    }
    let userId = existing?.user_id;
    if (!userId) {
      userId = crypto.randomUUID();
      const displayName = String(identity.name || 'Member').trim().slice(0, 80) || 'Member';
      try {
        await env.DB.batch([
          env.DB.prepare('INSERT INTO users (id, display_name, created_at) VALUES (?, ?, ?)').bind(userId, displayName, now()),
          env.DB.prepare('INSERT INTO identities (provider, subject, user_id) VALUES (?, ?, ?)').bind(provider, identity.subject, userId)
        ]);
      } catch {
        const raced = await env.DB.prepare('SELECT user_id FROM identities WHERE provider = ? AND subject = ?')
          .bind(provider, identity.subject).first();
        if (!raced) throw new Error('Account creation failed');
        userId = raced.user_id;
      }
    }
    const token = random();
    const old = await sessionFor(request, env, origin);
    const statements = [
      env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now()),
      env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, authenticated_at) VALUES (?, ?, ?, ?)')
        .bind(await digest(token), userId, now() + SESSION_SECONDS, now())
    ];
    if (old) statements.push(env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(old.hash));
    await env.DB.batch(statements);
    return redirect('/?auth=signed_in', [clear, cookie('session', token, SESSION_SECONDS, origin)]);
  } catch { return fail('failed'); }
}
export async function handleAccountRequest(request, env) {
  const url = new URL(request.url), origin = originFor(env);
  const path = url.pathname.replace(/\/$/, '');
  if (path === '/api/account' && request.method === 'GET' && !ready(env))
    return json({ configured: false, available: [], user: null, profile: null, linked: [] });
  if (!ready(env) || url.origin !== origin) return json({ error: 'Account service unavailable' }, 503);
  try {
    const match = path.match(/^\/api\/auth\/(google|github|linkedin)\/(start|callback)$/);
    if (match) {
      const [, provider, action] = match;
      if (!configured(env, provider)) return json({ error: 'Provider unavailable' }, 503);
      if (action === 'start') return await start(request, env, origin, provider);
      if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
      return await callback(request, env, origin, provider);
    }
    if (path === '/api/account' && request.method === 'GET') {
      const session = await sessionFor(request, env, origin);
      const available = Object.keys(providers).filter(p => configured(env, p));
      if (!session) return json({ configured: true, available, user: null, profile: null, linked: [] });
      const [profile, linked] = await Promise.all([
        env.DB.prepare('SELECT data FROM profiles WHERE user_id = ?').bind(session.id).first(),
        env.DB.prepare('SELECT provider FROM identities WHERE user_id = ?').bind(session.id).all()
      ]);
      return json({ configured: true, available, user: { id: session.id, name: session.display_name },
        profile: profile ? JSON.parse(profile.data) : null, linked: linked.results.map(r => r.provider) });
    }
    if (!sameOrigin(request, origin)) return json({ error: 'Forbidden' }, 403);
    const session = await sessionFor(request, env, origin);
    if (!session) return json({ error: 'Sign in required' }, 401);
    if (request.headers.get('X-JML-Account') !== session.id)
      return json({ error: 'account_changed' }, 409);
    if (path === '/api/account/profile' && request.method === 'PUT') {
      let value;
      try { value = cleanProfile(await smallJson(request)); } catch { return json({ error: 'Invalid profile' }, 400); }
      if (!value) return json({ error: 'Invalid profile' }, 400);
      await env.DB.prepare('INSERT INTO profiles (user_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
        .bind(session.id, JSON.stringify(value), now()).run();
      return json({ profile: value });
    }
    if (path === '/api/account/logout' && request.method === 'POST') {
      await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(session.hash).run();
      const response = json({ signedOut: true });
      response.headers.append('Set-Cookie', cookie('session', '', 0, origin));
      return response;
    }
    if (path === '/api/account/delete' && request.method === 'POST') {
      if (!recent(session)) return json({ error: 'reauth_required' }, 403);
      let data;
      try { data = await smallJson(request); } catch { return json({ error: 'Confirmation required' }, 400); }
      if (data?.confirm !== 'DELETE') return json({ error: 'Confirmation required' }, 400);
      await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(session.id).run();
      const response = json({ deleted: true });
      response.headers.append('Set-Cookie', cookie('session', '', 0, origin));
      return response;
    }
    return json({ error: 'Not found' }, 404);
  } catch {
    return json({ error: 'Account service unavailable' }, 503);
  }
}
