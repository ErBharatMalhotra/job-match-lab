# External-source validation

On 20 December 2026, the study collected 24 remote-labelled engineering
postings from the public [Greenhouse Job Board API](https://docs.greenhouse.io/job-board).
It sampled up to eight postings per board from Stripe, Datadog and Cloudflare,
excluding previously indexed or reviewed titles. Five-word shingle similarity
of 0.65 or more was used to exclude near duplicates. These boards remain
disabled in the production feed pending a separate reuse review.

The assistant labeled selected cues before running the frozen matcher.
The same assistant supplied the labels, so this is a separate-source sample
with no independent human adjudication. The study covers 23 selected cues
across a subset of postings and does not measure exhaustive skill recall.
Location labels describe the displayed location text, not work authorization.
Five initial target labels were corrected after evaluation because the target
country was absent from the displayed text. The [original labels](../evidence/benchmarks/external-cases.json)
and [corrections](../evidence/benchmarks/external-errata.json) are preserved.

The [baseline](../evidence/benchmarks/external-results.json) scored 14/24 on
original location labels, 19/24 after corrections, and 14/23 selected skill cues.
The matcher was then changed to preserve encoded HTML headings, recognize
remote-country labels and avoid promoting options to individual requirements.
The [regression replay](../evidence/benchmarks/external-regression.json) uses
the same sample after tuning. It scored 24/24 on corrected location labels and
21/23 selected skill cues. It cannot establish out-of-sample performance.
The location sample contains no labelled restricted cases.

## Reproduction

The raw snapshot remains in .evidence-private and is excluded from Git.
With that snapshot present, run

~~~powershell
node scripts/evaluate-external-validation.mjs --output .evidence-private/external-baseline-replay.json
node scripts/evaluate-external-validation.mjs --current --output .evidence-private/external-current-replay.json
~~~

The baseline loads the original matcher from Git. The current replay normalizes
the stored text again to approximate the updated ingestion path. The script
checks the snapshot hash. Public readers can inspect labels, outcomes and
synthetic regression tests. A new study requires a new snapshot and labels.
