import { makeJob } from './matching.js';

function date(value) {
  if (!value) return null;
  const parsed = new Date(typeof value === 'number' && value < 100000000000 ? value * 1000 : value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function fromHimalayas(j) {
  return { ...makeJob({
    source: 'Himalayas', sourceId: j.guid, title: j.title, company: j.companyName,
    location: j.locationRestrictions?.join(', ') || 'Unspecified',
    description: j.description, url: j.applicationLink || j.guid,
    publishedAt: date(j.pubDate), type: j.employmentType, category: (j.categories || []).join(' ')
  }), expiresAt: date(j.expiryDate) };
}

export function fromJobicy(j) {
  return makeJob({
    source: 'Jobicy', sourceId: j.id, title: j.jobTitle, company: j.companyName,
    location: j.jobGeo, description: j.jobDescription || j.jobExcerpt,
    url: j.url, publishedAt: date(j.pubDate), type: Array.isArray(j.jobType) ? j.jobType.join(', ') : j.jobType,
    category: j.jobCategory
  });
}

export function fromRemotive(j) {
  return makeJob({
    source: 'Remotive', sourceId: j.id, title: j.title, company: j.company_name,
    location: j.candidate_required_location, description: j.description,
    url: j.url, publishedAt: date(j.publication_date), type: j.job_type, category: j.category
  });
}

export function fromRemoteOK(j) {
  return makeJob({
    source: 'Remote OK', sourceId: j.id, title: j.position, company: j.company,
    location: j.location || 'Unspecified', description: j.description,
    url: j.url, publishedAt: date(j.date || j.epoch), type: 'Not specified', category: (j.tags || []).join(' ')
  });
}

export function fromGreenhouse(j, company) {
  return makeJob({
    source: 'Greenhouse', sourceId: company + ':' + j.id, title: j.title, company,
    location: j.location?.name, description: j.content, url: j.absolute_url,
    publishedAt: null, type: 'Not specified',
    remote: /\bremote\b|work from home|distributed/i.test((j.title || '') + ' ' + (j.location?.name || ''))
  });
}

export function fromLever(j, company) {
  return makeJob({
    source: 'Lever', sourceId: company + ':' + j.id, title: j.text, company,
    location: j.categories?.location, description: [j.descriptionPlain, ...(j.lists || []).map(x => x.content)].join(' '),
    url: j.hostedUrl, publishedAt: date(j.createdAt), type: j.categories?.commitment,
    remote: j.workplaceType === 'remote' || /\bremote\b|work from home|distributed/i.test((j.text || '') + ' ' + (j.categories?.location || ''))
  });
}

export function fromAshby(j, company) {
  return makeJob({
    source: 'Ashby', sourceId: company + ':' + j.id, title: j.title, company,
    location: j.location, description: j.descriptionPlain || j.descriptionHtml,
    url: j.jobUrl || j.applyUrl, publishedAt: date(j.publishedAt), type: j.employmentType,
    remote: j.isRemote === true || j.workplaceType === 'Remote' || /\bremote\b/i.test(j.location || '')
  });
}

export function fromSmartRecruiters(j, company) {
  return makeJob({
    source: 'SmartRecruiters', sourceId: company + ':' + j.id, title: j.name, company,
    location: [j.location?.city, j.location?.country].filter(Boolean).join(', '),
    description: Object.values(j.jobAd?.sections || {}).map(x => x.text || '').join(' '),
    url: j.applyUrl || j.postingUrl || j.ref, publishedAt: date(j.releasedDate), type: j.typeOfEmployment?.label,
    remote: j.location?.remote === true || /\bremote\b/i.test(j.name || '')
  });
}
