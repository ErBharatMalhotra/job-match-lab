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

## Planner calculation, 25 December

Subset sums now use contiguous blocks and allocate provider arrays only for
sources with in-pool gaps. Coverage-mode selection skips masks that cannot win.
The objective and tie ordering remain unchanged. Exhaustive fixture tests and
frozen validation reports cover the calculation.

On this Windows machine, 12 Node runs per goal against the same 4,257-posting
snapshot and India profile gave median coverage times of 16.5 ms before and
14 ms after, and resilience times of 24 ms before and 17 ms after. These are
small local samples collected in separate processes. They do not establish a
browser or device latency improvement. Run
`node scripts/benchmark-planner-performance.mjs` for current measurements.
# Location matching benchmark

The [location benchmark](../evidence/benchmarks/location-matching-speed.json)
compares the alias lookup against the previous implementation on the same
4,947-posting index. All 10,176 distinct location/country decisions agreed.
Three local Node runs measured 1,395–1,931 ms before and 283–340 ms after.
These timings include machine load and JIT effects and do not measure browser
rendering latency. The report records the index hash and baseline commit.

Run `node scripts/benchmark-location-matching.mjs <full-baseline-commit>` on
the matching index to repeat the comparison. The optional third argument writes
the report to a new file. Scheduled feed updates can change the index.
