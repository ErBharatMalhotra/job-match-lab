# Fresh planner quality validation

## Protocol fixed before collection

Use the existing bounded Himalayas and Jobicy collector once. It requests at
most 12 pages of 20 and 3 pages of 100 respectively, pauses between requests,
and stops a provider on error. Keep raw descriptions private and preserve
source links and derived cues. Do not retry rate limits or tune the planner
against this sample.

Freeze using the existing prior-study exclusions, then exclude IDs, URLs and
normalized titles from the previously published study fixtures. Retain the
hashed exclusion manifests and snapshot hashes. Related roles can still overlap.
The fixed evaluation uses the same training snapshot, fields, countries,
required and mention modes, 20/40/80 hour budgets and two illustrative cost
models as the broad study. Compare frequency-first and cheapest-first baselines.
Report ties, losses, insufficient cases, distinct postings and source breakdowns.
Scenarios overlap and do not measure human learning or hiring outcomes.

The collector and first freeze require the locally retained private study inputs.
Run the following with new private paths after reviewing source terms.

~~~powershell
node scripts/collect-broad-validation.mjs .evidence-private/fresh-quality-raw.json
node scripts/freeze-broad-validation.mjs .evidence-private/fresh-quality-raw.json .evidence-private/fresh-quality-base.json
node scripts/freeze-quality-holdout.mjs .evidence-private/fresh-quality-base.json
node scripts/evaluate-broad-validation.mjs --fresh-quality
node scripts/evaluate-broad-validation.mjs --fresh-quality --check
~~~

The public check uses frozen derived metadata and requires no network access.
Results remain a separate holdout from the earlier broad study.

## Results on 23 December 2026

The bounded collection made 15 requests and received 540 records. Both
providers completed their planned pages. After index and prior-study exclusions,
370 derived records remained. The additional published-fixture check removed 57.
The [fixture](../evidence/benchmarks/fresh-quality-fixture.json) retains links,
derived cues and exclusion hashes. Raw descriptions remain private.

On 24 December, the report was recomputed after the field classifier began
resolving recognizable legacy listings stored as `Other`. The frozen sample
and planner rules were unchanged. The updated
[report](../evidence/benchmarks/fresh-quality.json) contains 720 overlapping
scenarios. Of these, 246 had comparable gaps and 474 had insufficient data.
The comparable scopes covered 152 distinct postings.

| Baseline | Planner better | Tied | Planner worse |
| --- | ---: | ---: | ---: |
| Frequency first | 12 | 215 | 19 |
| Cheapest first | 12 | 220 | 14 |

The results do not establish a general advantage. Source-specific counts are
in the report. This is a fresh posting sample with synthetic profiles and
assistant-extracted cues, without independent human labels. No planner changes
were made in response to these results.
