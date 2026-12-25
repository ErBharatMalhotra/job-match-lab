import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { findAppScript } from '../../src/lib/live-index-verification.js';

export const sha256 = value => createHash('sha256').update(value).digest('hex');
export const isRevision = value => typeof value === 'string' && /^[a-f0-9]{40}$/i.test(value);
export const isBuildAsset = value => typeof value === 'string' && /^\/assets\/[\w.-]+\.(?:js|mjs|css|wasm)$/.test(value);

export function buildRevision(env = process.env, readGit = () => execFileSync('git', ['rev-parse', 'HEAD'], { encoding:'utf8', stdio:['ignore', 'pipe', 'ignore'] })) {
  const provided = env.CF_PAGES_COMMIT_SHA;
  if (provided) {
    if (!isRevision(provided)) throw new Error('Invalid Cloudflare build revision.');
    return provided.toLowerCase();
  }
  try {
    const revision = readGit().trim();
    return isRevision(revision) ? revision.toLowerCase() : null;
  } catch { return null; }
}

export function buildManifest(bundle, revision) {
  const entries = Object.values(bundle).filter(item => item.type === 'chunk' && item.isEntry);
  if (entries.length !== 1) throw new Error('Expected one application entry.');
  const entry = entries[0];
  return { version:1, revision, entry:'/' + entry.fileName, sha256:sha256(entry.code) };
}

export function verifyBuildArtifacts(manifest, html, entryBytes, expectedRevision) {
  if (!isRevision(expectedRevision)) throw new Error('Expected a full Git revision.');
  if (manifest?.version !== 1 || manifest.revision !== expectedRevision.toLowerCase())
    throw new Error('Production revision differs from the expected revision.');
  if (!/^\/assets\/[\w.-]+\.js$/.test(manifest.entry || '') || findAppScript(html) !== manifest.entry)
    throw new Error('Production HTML and manifest entries differ.');
  if (!/^[a-f0-9]{64}$/.test(manifest.sha256 || '') || sha256(entryBytes) !== manifest.sha256)
    throw new Error('Production entry hash differs from the manifest.');
  return true;
}

export function verifyAssetList(manifest) {
  if (!Array.isArray(manifest.assets) || !manifest.assets.length ||
      manifest.assets.some(asset => !isBuildAsset(asset.path) || !/^[a-f0-9]{64}$/.test(asset.sha256 || '')) ||
      new Set(manifest.assets.map(asset => asset.path)).size !== manifest.assets.length ||
      !manifest.assets.some(asset => asset.path === manifest.entry && asset.sha256 === manifest.sha256))
    throw new Error('Invalid production asset list.');
  return manifest.assets;
}
