# Planner adoption review

Two read-only Codex CLI runs reviewed the same uncommitted planner integration
at medium effort. Luna identified stale results after data changes. Astra also
identified an outside-pool estimate disappearing during edits and a stale
selection notice. These findings led to data-key invalidation, worker cleanup,
retained editable estimates and scope-bound notices.

The dashboard validates selected skills and budget before applying a plan.
Adoption changes the hypothetical dashboard for the session, leaving confirmed
profile skills unchanged. The standard planner remains available.
Edited estimates for missing skills remain available after navigation, including
skills outside the standard candidate pool.

The [metadata audit](../evidence/benchmarks/adoption-model-review.json) matches
CLI usage to completed local turn records. Each model ran once. This comparison
cannot establish general model superiority. Raw transcripts remain private.
The reconciliation script requires the original private logs.

Run `npm test`, `npm run build`, and
`node scripts/refinement-ui-check.mjs` against a production preview. The browser
check covers selection, navigation, reset, expiry, editable rare skills, worker
failure and keyboard cancellation.
