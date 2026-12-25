import { describe, expect, it } from 'vitest';
import { buildManifest, buildRevision, sha256, verifyAssetList, verifyBuildArtifacts } from '../scripts/lib/build-provenance.js';

const revision = 'a'.repeat(40);
const entry = '/assets/index-test.js';
const html = '<script type="module" src="' + entry + '"></script>';
const code = 'console.log("fixture")';
const bundle = { main: { type:'chunk', isEntry:true, fileName:entry.slice(1), code },
  css: { type:'asset', fileName:'assets/style.css' } };

describe('production build provenance', () => {
  it('uses the Cloudflare revision or an observed Git revision without inventing one', () => {
    expect(buildRevision({ CF_PAGES_COMMIT_SHA:revision }, () => 'b'.repeat(40))).toBe(revision);
    expect(buildRevision({}, () => revision + '\n')).toBe(revision);
    expect(buildRevision({}, () => { throw new Error('No Git'); })).toBeNull();
    expect(() => buildRevision({ CF_PAGES_COMMIT_SHA:'invalid' })).toThrow();
  });
  it('binds the expected revision to the HTML entry and its actual bytes', () => {
    const manifest = buildManifest(bundle, revision);
    expect(manifest).toEqual({ version:1, revision, entry, sha256:sha256(code) });
    expect(verifyBuildArtifacts(manifest, html, Buffer.from(code), revision)).toBe(true);
    expect(() => verifyBuildArtifacts(manifest, html, code, 'b'.repeat(40))).toThrow();
    expect(() => verifyBuildArtifacts(manifest, html.replace('test', 'old'), code, revision)).toThrow();
    expect(() => verifyBuildArtifacts(manifest, html, code + 'changed', revision)).toThrow();
    expect(() => verifyBuildArtifacts({ ...manifest, entry:'//example.com/x.js' }, html, code, revision)).toThrow();
  });
  it('rejects ambiguous application entries', () => {
    expect(() => buildManifest({}, revision)).toThrow();
    expect(() => buildManifest({ a:bundle.main, b:bundle.main }, revision)).toThrow();
  });
  it('requires a unique safe asset list containing the entry hash', () => {
    const manifest = buildManifest(bundle, revision);
    const asset = { path:entry, sha256:manifest.sha256 };
    expect(verifyAssetList({ ...manifest, assets:[asset] })).toEqual([asset]);
    expect(() => verifyAssetList({ ...manifest, assets:[asset, asset] })).toThrow();
    expect(() => verifyAssetList({ ...manifest, assets:[{ ...asset, path:'/assets/../secret.js' }] })).toThrow();
    expect(() => verifyAssetList({ ...manifest, assets:[] })).toThrow();
  });
});
