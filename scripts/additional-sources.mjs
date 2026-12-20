import {
  parseWwrRss, fromArbeitnow, fromWeWorkRemotely, fromRemoteJobs, fromRemoShift,
  fromRemoteFirst, fromDevGlobal, fromRemoteCategory
} from '../src/lib/additional-feeds.js';

function list(value, source) {
  if (!Array.isArray(value)) throw new Error('Unexpected response shape for ' + source);
  return value;
}

// Bounded requests to documented public endpoints. The scheduled sync runs daily.
export function additionalSources(getJson, getText) {
  const arbeitnow = async (host, uk) => {
    const jobs = [];
    for (let page = 1; page <= 2; page++) {
      const data = await getJson('https://' + host + '/api/job-board-api?page=' + page);
      jobs.push(...list(data.data, host).map(j => fromArbeitnow(j, uk)));
      if (!data.links?.next) break;
    }
    return jobs;
  };
  return [
    ['Arbeitnow', () => arbeitnow('www.arbeitnow.com', false)],
    ['Arbeitnow UK', () => arbeitnow('www.arbeitnow.co.uk', true)],
    ['We Work Remotely', async () => parseWwrRss(await getText('https://weworkremotely.com/remote-jobs.rss')).map(fromWeWorkRemotely)],
    ['RemoteJobs.org', async () => {
      const jobs = [];
      for (const offset of [0, 50, 100]) {
        const data = await getJson('https://remotejobs.org/api/v1/jobs?limit=50&offset=' + offset);
        jobs.push(...list(data.data, 'RemoteJobs.org').map(fromRemoteJobs));
        if (!data.pagination?.has_more) break;
      }
      return jobs;
    }],
    ['RemoShift', async () => {
      const jobs = [];
      for (let page = 1; page <= 4; page++) {
        const data = await getJson('https://remoshift.com/api/v1/jobs.open?per=25&page=' + page);
        const items = list(data.jobs, 'RemoShift');
        jobs.push(...items.map(fromRemoShift));
        if (items.length < 25) break;
      }
      return jobs;
    }],
    ['Remote First Jobs', async () => {
      const data = await getJson('https://remotefirstjobs.com/api/search-jobs?page=0');
      return list(data.jobs, 'Remote First Jobs').map(fromRemoteFirst);
    }],
    ['Dev Global Jobs', async () => {
      const data = await getJson('https://devglobaljobs.com/api/v1/jobs?remote=true&limit=100');
      return list(data.jobs, 'Dev Global Jobs')
        .filter(j => /remote|distributed|work from home|anywhere/i.test(j.location || ''))
        .map(fromDevGlobal);
    }],
    ['RemoteCategory', async () => {
      const jobs = [];
      for (const page of [1, 2]) {
        const data = await getJson('https://remotecategory.com/jobs-api/v1/jobs/?limit=50&page=' + page);
        jobs.push(...list(data.jobs, 'RemoteCategory').map(fromRemoteCategory));
        if (!data.pagination?.has_more) break;
      }
      return jobs;
    }]
  ];
}
