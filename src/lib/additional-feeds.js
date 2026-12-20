import { makeJob, normalizeText } from './matching.js';
import { XMLParser, XMLValidator } from 'fast-xml-parser';

const date = value => {
  if (!value) return null;
  const parsed = new Date(typeof value === 'number' && value < 100000000000 ? value * 1000 : value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
};
const text = value => normalizeText(value || '');

export function parseWwrRss(xml) {
  if (typeof xml !== 'string' || xml.length > 10_000_000 || /<!DOCTYPE|<!ENTITY/i.test(xml))
    throw new Error('Invalid or unsafe RSS');
  const valid = XMLValidator.validate(xml);
  if (valid !== true) throw new Error('Malformed RSS');
  const parsed = new XMLParser({ ignoreAttributes: true, processEntities: false }).parse(xml);
  const items = parsed.rss?.channel?.item;
  if (!items) throw new Error('Missing RSS items');
  return Array.isArray(items) ? items : [items];
}

export function fromArbeitnow(j, uk = false) {
  if (j.remote !== true) return null;
  return makeJob({
    source: uk ? 'Arbeitnow UK' : 'Arbeitnow', sourceId: j.slug || j.url,
    title: j.title, company: j.company_name, location: j.location,
    description: j.description, url: j.url, publishedAt: date(j.created_at),
    type: (j.job_types || []).join(', '), category: (j.tags || []).join(' '), remote: true
  });
}

export function fromWeWorkRemotely(j) {
  const fullTitle = text(j.title);
  const separator = fullTitle.indexOf(': ');
  if (separator < 1) return null;
  const expires = date(j.expires_at);
  if (expires && Date.parse(expires) <= Date.now()) return null;
  const country = text(j.country).replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '').replace(/\s+/g, ' ').trim();
  return makeJob({
    source: 'We Work Remotely', sourceId: text(j.guid || j.link),
    title: fullTitle.slice(separator + 2), company: fullTitle.slice(0, separator),
    location: country || text(j.region) || 'Unspecified',
    description: j.description, url: text(j.link), publishedAt: date(j.pubDate),
    type: text(j.type), category: text(j.category), remote: true
  });
}

export function fromRemoteJobs(j) {
  return makeJob({
    source: 'RemoteJobs.org', sourceId: j.id, title: j.title, company: j.company?.name,
    location: j.location, description: j.description, url: j.url, publishedAt: date(j.posted_at),
    type: j.type, category: j.category?.name, remote: true
  });
}

export function fromRemoShift(j) {
  return makeJob({
    source: 'RemoShift', sourceId: j.id, title: j.title?.trim(), company: j.company,
    location: j.location || (j.work_anywhere ? 'Worldwide' : 'Unspecified'),
    url: j.detail_url, publishedAt: date(j.posted_at), remote: true
  });
}

export function fromRemoteFirst(j) {
  return makeJob({
    source: 'Remote First Jobs', sourceId: j.id, title: j.title, company: j.company_name,
    location: Array.isArray(j.locations) ? j.locations.join(', ') : j.locations,
    description: j.description, url: j.url, publishedAt: date(j.published_at),
    category: j.category, remote: true
  });
}

export function fromDevGlobal(j) {
  return makeJob({
    source: 'Dev Global Jobs', sourceId: j.id, title: j.title, company: j.organization,
    location: j.location || j.country, description: j.descriptionExcerpt, url: j.url,
    publishedAt: date(j.postedAt), type: j.jobType, category: j.category, remote: true
  });
}

export function fromRemoteCategory(j) {
  return makeJob({
    source: 'RemoteCategory', sourceId: j.id, title: j.title, company: j.platform_name,
    location: (j.countries || []).join(', ') || j.country, url: j.url,
    publishedAt: date(j.posted_at), category: j.category, remote: true
  });
}
