import { makeJob } from './matching.js';

export const USAJOBS_SEARCH_URL = 'https://data.usajobs.gov/api/search?RemoteIndicator=True&WhoMayApply=Public&ResultsPerPage=100&Fields=Full';
export function usajobsHeaders(key, email) {
  if (!key?.trim() || !email?.trim()) return null;
  return { 'Authorization-Key':key.trim(), 'User-Agent':email.trim(), Host:'data.usajobs.gov' };
}
// The request uses the documented RemoteIndicator=True filter. Federal remote
// roles may still have US residency or citizenship requirements.
export function fromUsajobs(item) {
  const d = item?.MatchedObjectDescriptor;
  if (!item?.MatchedObjectId || !d?.PositionTitle || !d.PositionURI) return null;
  return makeJob({
    source:'USAJOBS', sourceId:item.MatchedObjectId, title:d.PositionTitle,
    company:d.OrganizationName || d.DepartmentName || 'US federal agency',
    location:'Remote · ' + (d.PositionLocationDisplay || 'United States'),
    description:[d.QualificationSummary, d.UserArea?.Details?.Requirements, d.UserArea?.Details?.MajorDuties].filter(Boolean).join('\n'),
    url:d.PositionURI, publishedAt:d.PublicationStartDate || d.PositionStartDate || null,
    type:d.PositionSchedule?.map(s => s.Name).filter(Boolean).join(', ') || 'Not specified',
    category:d.JobCategory?.map(c => c.Name).filter(Boolean).join(' ') || '', remote:true
  });
}
export async function fetchUsajobs(request, readJson, headers) {
  if (!headers) throw new Error('USAJOBS credentials required');
  const response = await request(USAJOBS_SEARCH_URL, { headers, redirect:'error' });
  const data = await readJson(response);
  const items = data?.SearchResult?.SearchResultItems;
  if (!Array.isArray(items)) throw new Error('Unexpected USAJOBS response');
  return items.map(fromUsajobs).filter(Boolean);
}
