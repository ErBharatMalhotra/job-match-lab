# Quality pass

## Planner

The standard planner still searches 16 frequent skills. The optional broader
search explores unions of posting gaps across all detected skills, starting
with the standard result as its comparison. It keeps the better plan under
the selected objective. It runs in a browser worker with a node and branch
limit, cancellation and a 15-second timeout. A failed search leaves the
standard plan intact.

An untruncated search covers all useful minimum-cost combinations. When
truncated, the interface reports a coverage upper bound and avoids claiming
optimality. Users can inspect the broader result and explicitly select it for
the dashboard during the current session. Restoring the standard plan, changing
scope or estimates, or changes to planning data invalidate the selection.
Confirmed profile skills remain unchanged. The budget comparison continues to
use the standard planner.

Tests compare small cases with exhaustive subsets and exercise a rare skill
outside the top 16. Run `npm test` and
`node scripts/refinement-ui-check.mjs` against a production preview.

## Data and release safety

Explicit phrases such as “Python is not essential” stay out of required cues.
Failed or unknown source responses cannot refresh a posting's observation.
The feed merge retains prior observations according to its existing policy.
These changes apply to future extraction and sync runs. Existing stored cues
are not reclassified in place.

## Validation

The [refinement report](../evidence/benchmarks/refinement-validation.json)
compares the standard and broader plans on 24 fixed illustrative scopes.
Eight had comparable held-out gaps and all eight tied. Sixteen lacked data.
The holdout was previously inspected in other studies. These overlapping
scenarios do not establish general superiority or human usefulness.
Run `node scripts/evaluate-refinement.mjs --check` to reproduce the report.

### Separate holdout protocol

Before collecting another sample, fix the same six profiles, two cue modes,
two budgets and hour estimates in `evaluate-refinement.mjs`. Train on the
source-transfer fixture. Collect at most 12 Himalayas pages and three Jobicy
pages, with the existing 2.5-second pause and stop-on-error policy. Exclude
index and prior-study IDs, URLs and titles. Keep raw descriptions private.
Compare held-out detected coverage for the standard and broader selections,
including ties, losses and insufficient scopes. Do not tune against the sample.

The separate collection completed 15 requests and received 540 records.
After exclusions, 86 records remained in the
[fixture](../evidence/benchmarks/refinement-holdout-fixture.json).
Six of 24 scopes had comparable gaps. All six tied and 18 lacked data.
The [results](../evidence/benchmarks/refinement-holdout-results.json) can be
rechecked with `node scripts/evaluate-refinement.mjs --fresh --check`.
Related roles may still overlap, and the profiles and hours are illustrative.

## Performance and accessibility

On the local 2,897-posting snapshot, five Node runs gave median times of
38 ms for the standard plan and 68 ms for the broader search. A single
390 × 844 headless Chromium run at 4× CPU throttling took 2,016 ms from
click to displayed result. Device and network performance can differ.
Reproduce with `node scripts/benchmark-planner-performance.mjs` and
`node scripts/benchmark-browser-planner.mjs` against a preview.

The browser check exercises keyboard activation, status output, source links,
resetting stale results on expiry, out-of-pool cost editing, adoption, restoring,
cancellation and worker failure. Axe checks the
new region. Screen-reader speech and independent human usability remain
unverified.
