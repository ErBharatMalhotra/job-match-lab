import { execFileSync } from 'node:child_process';
import { isRevision, sha256, verifyAssetList, verifyBuildArtifacts } from './lib/build-provenance.js';

const args = process.argv.slice(2);
const revisionFlag = args.indexOf('--revision');
const revision = revisionFlag >= 0 ? args[revisionFlag + 1] :
  execFileSync('git', ['rev-parse', 'HEAD'], { encoding:'utf8' }).trim();
if (!isRevision(revision)) throw new Error('Supply a full revision with --revision.');
const base = new URL(process.env.APP_URL || 'https://job-match-lab.pages.dev/');
const attempts = args.includes('--once') ? 1 : 24;

async function get(path) {
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw new Error('Unexpected asset origin.');
  url.searchParams.set('verify', String(Date.now()));
  const response = await fetch(url, { cache:'no-store', signal:AbortSignal.timeout(15000) });
  if (!response.ok || new URL(response.url).origin !== base.origin) throw new Error('HTTP ' + response.status);
  return response;
}

let verified = false;
for (let attempt = 1; attempt <= attempts; attempt++) {
  try {
    const manifest = await (await get('/build-info.json')).json();
    if (!/^\/assets\/[\w.-]+\.js$/.test(manifest.entry || '')) throw new Error('Invalid entry path.');
    const html = await (await get('/')).text();
    const entry = Buffer.from(await (await get(manifest.entry)).arrayBuffer());
    verifyBuildArtifacts(manifest, html, entry, revision);
    const assets = verifyAssetList(manifest);
    const remaining = assets.filter(asset => asset.path !== manifest.entry);
    for (let i = 0; i < remaining.length; i += 4) {
      await Promise.all(remaining.slice(i, i + 4).map(async asset => {
        const bytes = Buffer.from(await (await get(asset.path)).arrayBuffer());
        if (sha256(bytes) !== asset.sha256) throw new Error('Production asset hash differs: ' + asset.path);
      }));
    }
    console.log(JSON.stringify({ verified:true, revision:manifest.revision, entry:manifest.entry,
      sha256:manifest.sha256, verifiedAssets:assets.length }));
    verified = true;
    break;
  } catch (error) {
    console.log('Attempt ' + attempt + '/' + attempts + ': ' + error.message);
    if (attempt < attempts) await new Promise(resolve => setTimeout(resolve, 15000));
  }
}
if (!verified) {
  console.error('Production build was not verified within the observation window.');
  process.exitCode = 1;
}
