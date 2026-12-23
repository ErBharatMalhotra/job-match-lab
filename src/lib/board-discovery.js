const hosts = new Map([
  ['boards.greenhouse.io', 'greenhouse'], ['job-boards.greenhouse.io', 'greenhouse'],
  ['jobs.lever.co', 'lever'], ['jobs.ashbyhq.com', 'ashby'], ['jobs.smartrecruiters.com', 'smartrecruiters']
]);
const reserved = new Set(['embed', 'api', 'jobs', 'job', 'search', 'careers', 'apply', 'login']);

// Extract board identifiers only. Links and README text remain untrusted input.
export function extractBoardLeads(markdown) {
  const found = new Map();
  for (const match of String(markdown || '').matchAll(/https?:\/\/[^\s<>"'`\])]+/gi)) {
    let url;
    try { url = new URL(match[0]); } catch { continue; }
    const provider = hosts.get(url.hostname.toLowerCase());
    const slug = url.pathname.split('/')[1] || '';
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !provider ||
        !/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(slug) || reserved.has(slug.toLowerCase())) continue;
    const key = (provider + ':' + slug).toLowerCase();
    if (!found.has(key)) found.set(key, { provider, slug, boardUrl:'https://' + url.hostname + '/' + slug });
  }
  return [...found.values()];
}

export function mergeBoardLeads(previous, discoveries, registry, now) {
  const known = new Set((registry?.boards || []).map(b => (b.provider + ':' + b.slug).toLowerCase()));
  const rows = new Map((previous?.candidates || []).filter(b => !known.has((b.provider + ':' + b.slug).toLowerCase()))
    .map(b => [(b.provider + ':' + b.slug).toLowerCase(), b]));
  for (const { board, repository } of discoveries) {
    const key = (board.provider + ':' + board.slug).toLowerCase();
    if (known.has(key)) continue;
    const prior = rows.get(key);
    const repositories = [...new Set([...(prior?.repositories || []), repository])].slice(0, 3);
    rows.set(key, { ...(prior || board), status:'needs_review', firstSeenAt:prior?.firstSeenAt || now,
      lastSeenAt:now, repositories });
  }
  return [...rows.values()].sort((a, b) => (b.lastSeenAt || '').localeCompare(a.lastSeenAt || '') ||
    (a.provider + ':' + a.slug).localeCompare(b.provider + ':' + b.slug));
}

export function boardCheckUrl(provider, slug) {
  if (!/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(slug || '')) return null;
  const urls = {
    greenhouse:'https://boards-api.greenhouse.io/v1/boards/' + slug,
    lever:'https://api.lever.co/v0/postings/' + slug + '?mode=json&limit=1',
    ashby:'https://api.ashbyhq.com/posting-api/job-board/' + slug,
    smartrecruiters:'https://api.smartrecruiters.com/v1/companies/' + slug + '/postings?limit=1'
  };
  return Object.hasOwn(urls, provider) ? urls[provider] : null;
}

export function validBoardPayload(provider, data) {
  if (provider === 'greenhouse') return typeof data?.name === 'string' && !!data.name.trim();
  if (provider === 'lever') return Array.isArray(data);
  if (provider === 'ashby') return Array.isArray(data?.jobs);
  if (provider === 'smartrecruiters') return Array.isArray(data?.content);
  return false;
}

// Rotate among providers and revisit old checks weekly.
export function selectBoardChecks(candidates, now = Date.now(), perProvider = 3) {
  const age = 7 * 24 * 60 * 60 * 1000;
  const providers = ['greenhouse', 'lever', 'ashby', 'smartrecruiters'];
  return providers.flatMap(provider => candidates.filter(board => board.provider === provider &&
    (!Number.isFinite(Date.parse(board.endpointCheck?.at || '')) || now - Date.parse(board.endpointCheck.at) >= age))
    .sort((a, b) => (a.endpointCheck?.at || '').localeCompare(b.endpointCheck?.at || '') ||
      a.slug.localeCompare(b.slug)).slice(0, perProvider));
}
