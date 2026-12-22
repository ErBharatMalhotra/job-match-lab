// Shared host pacing and persistent source backoff for scheduled feed reads.
const HOUR = 3600000;
const SOURCE_BUDGETS = {
  himalayas:20, arbeitnow:2, 'arbeitnow uk':2, 'remotejobs.org':3,
  remoshift:4, remotecategory:2
};
export function sourceRequestBudget(name) {
  return SOURCE_BUDGETS[String(name).toLowerCase()] || 1;
}
export function retryAfterTime(value, now = Date.now()) {
  if (!value) return null;
  const seconds = /^\d+(?:\.\d+)?$/.test(value.trim()) ? Number(value) : null;
  const time = seconds === null ? Date.parse(value) : now + Math.ceil(seconds * 1000);
  return Number.isFinite(time) && time >= now && time <= 8640000000000000 ? time : null;
}
export function sourceBackoff(previous, error, now = Date.now()) {
  const failures = Math.min(30, (previous?.consecutiveFailures || 0) + 1);
  const local = now + Math.min(24 * HOUR, HOUR * 2 ** Math.min(5, failures - 1));
  return { consecutiveFailures:failures, retryAt:new Date(Math.max(local, error?.retryAt || 0)).toISOString(),
    ...(error?.retryHost ? { retryHost:error.retryHost, hostRetryAt:new Date(error.retryAt).toISOString() } : {}) };
}
export function createFeedRequester({ fetchImpl = fetch, now = Date.now,
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms)), minGap = 1200, maxPerHost = 100,
  previousStatuses = [], headers = {} } = {}) {
  const hosts = new Map(), blocked = new Map(), queues = new Map();
  for (const status of previousStatuses) {
    const time = Date.parse(status.hostRetryAt || '');
    if (status.retryHost && Number.isFinite(time) && time > now())
      blocked.set(status.retryHost, Math.max(time, blocked.get(status.retryHost) || 0));
  }
  const requestOnce = async (url, options) => {
    const host = new URL(url).host.toLowerCase();
    // Serialize requests to each host even if a caller starts them concurrently.
    const previous = queues.get(host) || Promise.resolve();
    const operation = previous.catch(() => {}).then(async () => {
      const stop = blocked.get(host);
      if (stop && stop > now()) throw Object.assign(new Error('Host cooldown active'), { retryHost:host, retryAt:stop });
      const state = hosts.get(host) || { count:0, lastStart:null };
      if (state.count >= maxPerHost) throw new Error('Host request budget exhausted');
      if (state.lastStart !== null) await sleep(Math.max(0, minGap - (now() - state.lastStart)));
      state.lastStart = now(); state.count++; hosts.set(host, state);
      const response = await fetchImpl(url, { ...options, redirect:options.redirect === 'error' ? 'error' : 'manual',
        headers:{ ...headers, ...options.headers }, signal:AbortSignal.timeout(30000) });
      if (!response.ok && ![301,302,303,307,308].includes(response.status)) {
        const retry = retryAfterTime(response.headers.get('retry-after'), now());
        const error = new Error('HTTP ' + response.status);
        if (response.status === 429 || (response.status === 503 && retry !== null)) {
          error.retryAt = Math.max(now() + 1000, retry ?? now() + HOUR);
          error.retryHost = host; blocked.set(host, error.retryAt);
        }
        await response.body?.cancel();
        throw error;
      }
      return response;
    });
    queues.set(host, operation);
    return operation;
  };
  const request = async (url, options = {}) => {
    let current = new URL(url);
    for (let redirects = 0; redirects <= 4; redirects++) {
      const response = await requestOnce(current, options);
      if (![301,302,303,307,308].includes(response.status)) return response;
      const location = response.headers.get('location');
      await response.body?.cancel();
      if (!location || options.redirect === 'error') throw new Error('Feed redirect rejected');
      const next = new URL(location, current);
      if (next.protocol !== 'https:' || next.username || next.password ||
          (options.headers && next.origin !== current.origin)) throw new Error('Feed redirect rejected');
      current = next;
    }
    throw new Error('Too many feed redirects');
  };
  return request;
}
