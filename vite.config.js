import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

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
export default defineConfig({ plugins: [react(), localGuestAccount()] });
