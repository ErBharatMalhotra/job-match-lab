# Workspace startup

Optional workspaces load on demand. The explorer retains the account check
before reading private workspace state. A static status is available while the
app opens, and a failed workspace load offers a page reload with a warning about
unsaved changes.

## Local comparison, 24 December 2026

The production preview was opened in three fresh Chromium contexts on the
same Windows machine with the same job index. The baseline was commit
`0e9d341`. JavaScript transfer sizes reported by the browser were 168,002 bytes
before and 140,368 bytes after, a 16.4% reduction. Resource counts increased
from 13–14 to 23–24 as shared code moved into separate chunks.

Elapsed times after network idle were 1,076–1,507 ms before and
1,065–1,477 ms in the first after run. Long-task totals varied from 135–210 ms
before and 139–206 ms after. These small samples do not establish a latency
improvement. Transfer sizes depend on server compression and caching.

Run `node scripts/measure-startup.mjs` against a production preview with
`APP_URL` set to its URL. Compare revisions using the same browser, index,
machine and network conditions. The script measures elapsed time after network
idle and browser-reported resource transfer sizes. It does not measure field
Core Web Vitals.

`node scripts/workspace-loading-check.mjs` verifies that optional workspace
chunks are deferred, the workspaces open, and an interrupted chunk load exposes
the recovery message. This check uses an isolated browser context.
