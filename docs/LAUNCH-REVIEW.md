# Launch review

## Feed reliability

The source panel shows recent and retained posting counts, the last successful
check and a sanitized reason for failures. Retained records are never presented
as confirmed open or closed. The index health workflow checks the committed
snapshot daily and on demand. It fails when the index is over 28 hours old or
unusable. A partial source failure remains visible in the report.

GitHub scheduled workflows can be delayed or dropped, as described in the
[GitHub documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
The watchdog reports a stale index. It cannot guarantee execution or repair
provider access. A maintainer can trigger the sync manually when appropriate.
Respect provider terms and rate limits.

The December 20 snapshot contained 9 successful sources and 3 failures.
Arbeitnow UK and RemoShift returned HTTP 403. RemoteCategory returned HTML
instead of JSON. The remaining records from unsuccessful sources are retained
with uncertainty labels. A fresh sync was deferred during this review to avoid
exceeding the Remotive request budget.

## Verification

- Unit tests and production build cover the decision guide and feed diagnostics.
- Browser checks exercise keyboard interaction, mobile layout, local resume
  import and network privacy using synthetic data.
- Automated accessibility checks cover 15 page states. These checks cannot
  replace a full accessibility audit.
- The [sampled link audit](../evidence/benchmarks/launch-link-health.json)
  found 14 reachable links, 0 confirmed missing and 4 inconclusive results
  out of 18. Network reachability does not establish vacancy status.
- The [decision invariant report](../evidence/benchmarks/opportunity-review.json)
  uses synthetic profiles. The [selected cue review](../evidence/benchmarks/decision-cue-review.json)
  found 3 missed required cues out of 9 in a small assistant-labeled sample.
  This is insufficient to estimate real-world accuracy or hiring outcomes.

## Run locally

```powershell
npm test
npm run build
node scripts/check-index-health.mjs
node scripts/evaluate-opportunity-review.mjs
```

The health command uses the current time and may fail as the snapshot ages.
Browser checks require Chromium and a running preview server.
