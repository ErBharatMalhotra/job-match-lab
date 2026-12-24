import { describe, expect, it } from 'vitest';
import { classifyField, jobField, JOB_FIELDS } from '../src/lib/fields.js';
import {
  parseWwrRss, fromArbeitnow, fromWeWorkRemotely, fromRemoteJobs,
  fromRemoShift, fromRemoteFirst, fromDevGlobal, fromRemoteCategory
} from '../src/lib/additional-feeds.js';
import { additionalSources } from '../scripts/additional-sources.mjs';

describe('cross-field classification', () => {
  it.each([
    ['Senior Software Engineer', 'Technology'],
    ['Financial Controller', 'Finance & Accounting'],
    ['Customer Support Agent', 'Customer Support'],
    ['Product Designer', 'Design & Creative'],
    ['Product Analyst', 'Product & Project'],
    ['Registered Nurse', 'Healthcare'],
    ['Curriculum Developer', 'Education'],
    ['Sales Engineer', 'Sales & Business Development'],
    ['Recruitment Partner', 'People & HR'],
    ['Legal Counsel', 'Legal & Compliance'],
    ['Supply Chain Planner', 'Logistics & Supply Chain'],
    ['Civil Engineer', 'Engineering & Manufacturing'],
    ['Research Scientist', 'Science & Research'],
    ['French Translator', 'Languages & Translation'],
    ['Content Reviewer', 'Marketing & Content'],
    ['Project Coordinator', 'Product & Project'],
    ['Senior Product Builder', 'Product & Project'],
    ['Senior ERP Solutions Consultant', 'Technology'],
    ['Adversary Emulation Manager', 'Technology'],
    ['Lead Solutions Architect', 'Technology'],
    ['Cyber Security Analyst', 'Technology'],
    ['Accounts Payable Specialist', 'Finance & Accounting'],
    ['Senior Compensation Partner', 'People & HR'],
    ['Telugu Voice Recording Participant', 'Languages & Translation'],
    ['Pflichtpraktikum als Grafikdesigner (gn)', 'Design & Creative'],
    ['Senior Revenue Ops', 'Sales & Business Development'],
    ['Unusual role', 'Other']
  ])('%s maps to %s', (title, field) => {
    expect(classifyField(title)).toBe(field);
    expect(JOB_FIELDS).toContain(field);
  });
  it('uses source categories as a fallback and preserves stored fields', () => {
    expect(classifyField('Specialist', 'Healthcare')).toBe('Healthcare');
    expect(classifyField('Online Adjunct Faculty - Intro to Game Development', 'Adjunct-Faculty Programming-Instructor'))
      .toBe('Education');
    expect(classifyField('Specialist', 'Programming-Instructor')).toBe('Education');
    expect(classifyField('Principal, Portfolio Management', 'Portfolio-Manager Business-Development-Manager'))
      .toBe('Finance & Accounting');
    expect(classifyField('Key Account Director', 'Customer-Success-Director Key-Account-Director'))
      .toBe('Sales & Business Development');
    expect(classifyField('Specialist', 'Customer-Support-Specialist')).toBe('Customer Support');
    expect(classifyField('Specialist Solutions II', 'Programming', 'RemoteJobs.org')).toBe('Technology');
    expect(classifyField('Head of Security', 'Cyber Security', 'RemoteJobs.org')).toBe('Technology');
    expect(classifyField('Bilingual Project Contributor (Luo / English)')).toBe('Other');
    expect(classifyField('Specialist Solutions II', 'programming', 'Remote OK')).toBe('Other');
    expect(jobField({ title: 'Oracle Database Consultant', category: 'Programming',
      source: 'RemoteJobs.org', field: 'Other' })).toBe('Technology');
    expect(jobField({ title: 'Specialist', field: 'Education' })).toBe('Education');
    expect(jobField({ title: 'Accounts Payable Specialist', field: 'Other' })).toBe('Finance & Accounting');
    expect(jobField({ title: 'Unusual role', field: 'Other' })).toBe('Other');
    expect(jobField({ title: 'Accountant' })).toBe('Finance & Accounting');
  });
});

describe('additional feeds', () => {
  const base = { id: 1, title: 'Accountant', company: 'Example',
    url: 'https://example.com/job/1', location: 'Worldwide' };
  it('only accepts explicitly remote Arbeitnow jobs', () => {
    const item = { slug: 'one', title: 'Accountant', company_name: 'Example',
      url: base.url, location: 'Germany', remote: true, tags: ['Finance'] };
    expect(fromArbeitnow(item)).toMatchObject({ source: 'Arbeitnow', field: 'Finance & Accounting', remote: true });
    expect(fromArbeitnow({ ...item, remote: false })).toBeNull();
    expect(fromArbeitnow(item, true).source).toBe('Arbeitnow UK');
  });
  it('parses RSS safely and retains the source link', () => {
    const xml = '<rss><channel><item><title>Example: Accountant</title><link>https://example.com/a?x=1&amp;y=2</link><country>Canada</country><description>Excel</description></item></channel></rss>';
    const item = parseWwrRss(xml)[0];
    expect(fromWeWorkRemotely(item)).toMatchObject({ title: 'Accountant', company: 'Example',
      source: 'We Work Remotely', url: 'https://example.com/a?x=1&y=2' });
    expect(() => parseWwrRss('<!DOCTYPE rss [<!ENTITY x "x">]><rss/>')).toThrow();
    expect(() => parseWwrRss('<rss><channel>')).toThrow();
  });
  it('normalizes each public JSON schema without inventing requirements', () => {
    expect(fromRemoteJobs({ ...base, company: { name: 'Example' }, category: { name: 'Finance' } }))
      .toMatchObject({ source: 'RemoteJobs.org', field: 'Finance & Accounting' });
    expect(fromRemoShift({ ...base, detail_url: base.url, work_anywhere: true }))
      .toMatchObject({ source: 'RemoShift', url: base.url });
    expect(fromRemoteFirst({ ...base, company_name: 'Example', locations: [] }))
      .toMatchObject({ source: 'Remote First Jobs', location: 'Unspecified' });
    expect(fromDevGlobal({ ...base, organization: 'Example' })).toMatchObject({ source: 'Dev Global Jobs' });
    expect(fromRemoteCategory({ ...base, platform_name: 'Example', countries: ['Canada'] }))
      .toMatchObject({ source: 'RemoteCategory', location: 'Canada' });
    expect(fromRemoteCategory({ ...base, url: 'javascript:alert(1)', platform_name: 'Example' })).toBeNull();
  });
  it('fails malformed responses and respects bounded pagination', async () => {
    const calls = [];
    const sources = additionalSources(async url => {
      calls.push(url);
      return { data: [], links: { next: null }, pagination: { has_more: false } };
    }, async () => '<rss><channel><item><title>A: B</title></item></channel></rss>');
    await sources.find(([name]) => name === 'Arbeitnow')[1]();
    await sources.find(([name]) => name === 'RemoteJobs.org')[1]();
    expect(calls).toHaveLength(2);
    const broken = additionalSources(async () => ({}), async () => '');
    await expect(broken.find(([name]) => name === 'RemoteJobs.org')[1]()).rejects.toThrow();
  });
});
