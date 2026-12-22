import { describe, expect, it } from 'vitest';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);
async function check(mode, respond) {
  const server = createServer((req, res) => {
    const result = respond(req.url);
    res.writeHead(result.status || 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result.body));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    return await execute(process.execPath, ['scripts/check-refresh-policy.mjs', mode], { env: {
      ...process.env, GITHUB_API_URL: 'http://127.0.0.1:' + server.address().port,
      GITHUB_REPOSITORY: 'example/repo', GITHUB_RUN_ID: '999', GITHUB_RUN_ATTEMPT: '1',
      GITHUB_TOKEN: 'test-token', GITHUB_OUTPUT: ''
    } });
  } finally { await new Promise(resolve => server.close(resolve)); }
}
describe('GitHub refresh preflight', () => {
  it('counts failed fetch attempts toward cooldown', async () => {
    const now = new Date().toISOString();
    const result = await check('primary', url => url.includes('workflows/')
      ? { body: { workflow_runs: [{ id: 1, status: 'completed', created_at: now, updated_at: now }] } }
      : { body: { jobs: [{ steps: [{ name: 'Refresh feeds', status: 'completed', conclusion: 'failure', started_at: now }] }] } });
    expect(JSON.parse(result.stdout)).toMatchObject({ allow: false, reason: 'Refresh cooldown is active' });
  });
  it('fails closed if the Actions API is unavailable', async () => {
    await expect(check('primary', () => ({ status: 503, body: {} }))).rejects.toThrow('GitHub Actions API HTTP 503');
  });
  it('avoids dispatching while another refresh is queued', async () => {
    const now = new Date().toISOString();
    const result = await check('recovery', url => url.includes('workflows/')
      ? { body: { workflow_runs: [{ id: 1, status: 'queued', created_at: now }] } }
      : { body: { jobs: [] } });
    expect(JSON.parse(result.stdout)).toMatchObject({ allow: false, active: true });
  });
  it('also blocks a primary refresh while another run is active', async () => {
    const now = new Date().toISOString();
    const result = await check('primary', url => url.includes('workflows/')
      ? { body: { workflow_runs: [{ id: 1, status: 'in_progress', created_at: now, updated_at: now }] } }
      : { body: { jobs: [] } });
    expect(JSON.parse(result.stdout)).toMatchObject({ allow: false, active: true, reason:'A refresh workflow is active' });
  });
});
