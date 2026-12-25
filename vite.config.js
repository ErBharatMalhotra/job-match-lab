import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { buildManifest, buildRevision, isBuildAsset, sha256 } from './scripts/lib/build-provenance.js';

function productionBuildManifest() {
  return {
    name: 'production-build-manifest',
    apply: 'build',
    async writeBundle(options, bundle) {
      const manifest = buildManifest(bundle, buildRevision());
      const directory = resolve(options.dir || 'dist');
      // Other build plugins can still alter the entry after generateBundle.
      manifest.sha256 = sha256(await readFile(resolve(directory, manifest.entry.slice(1))));
      const paths = Object.values(bundle).map(item => '/' + item.fileName).filter(isBuildAsset).sort();
      manifest.assets = await Promise.all(paths.map(async path => ({
        path, sha256:sha256(await readFile(resolve(directory, path.slice(1))))
      })));
      await writeFile(resolve(directory, 'build-info.json'), JSON.stringify(manifest, null, 2) + '\n');
    }
  };
}

// Local Vite servers have no Cloudflare account API. Explicitly identify them
// as guest-only rather than treating an HTML fallback as a verified session.
function localGuestAccount() {
  const install = server => { server.middlewares.use((req, res, next) => {
    if (req.method !== 'GET' || req.url?.split('?')[0] !== '/api/account') return next();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ configured: false, available: [], user: null, profile: null, linked: [] }));
  }); };
  return { name: 'local-guest-account', configureServer: install, configurePreviewServer: install };
}
export default defineConfig({ plugins: [react(), localGuestAccount(), productionBuildManifest()] });
