# Posting cue validation

On 20 December 2026, we sampled 25 previously unseen Himalayas postings using
five fixed engineering queries. The collector took the first five unique IDs per
query, with at most two pages per query. Existing indexed and prior review IDs
were excluded. The source is [Himalayas](https://himalayas.app/docs/remote-jobs-api).
The raw descriptions remain in the ignored private snapshot.

The assistant labeled selected skill cues before running the classifier. This
was one pass by the same assistant, with no independent human adjudication.
Two pairs had duplicate or near-duplicate text. Duplicate entries were excluded
from skill scoring. The [frozen cases](../evidence/benchmarks/heldout-cases.json)
include source links, expected labels and a snapshot hash. The
[errata](../evidence/benchmarks/heldout-errata.json) preserve subsequent label
corrections separately from the original labels.

| Check | Original matcher | Revised matcher |
| --- | --- | --- |
| Explicit country eligibility | 17/25 | 25/25 |
| Selected skill cues, original labels | 35/58 | 46/58 |
| Selected skill cues, corrected labels | 37/58 | 51/58 |

See the [baseline](../evidence/benchmarks/heldout-baseline.json) and
[revised results](../evidence/benchmarks/heldout-results.json) for individual
outcomes and confusion counts. The revised matcher recognizes more qualification
headings, explicit optional lists and country names. It keeps examples and
alternatives conservative.

These are selected cues from one source, not exhaustive extraction recall or a
representative accuracy estimate. Country checks use the API's explicit
restrictions. Unknown regions and time zones remain uncertain. The revised
matcher was tuned on this sample, so it is now a regression set. A new independently
labeled sample would be needed to estimate generalization.

## Reproduce locally

With the original private snapshot present, run

~~~powershell
node scripts/evaluate-heldout.mjs --baseline --output .evidence-private/baseline-replay.json
node scripts/evaluate-heldout.mjs --output .evidence-private/revised-replay.json
~~~

The evaluator verifies the snapshot hash and records the matcher source hash.
The baseline is loaded from the original Git commit. The private snapshot is
not distributed, so public readers can inspect the labels, results and
synthetic regression tests, and can collect a new sample for a separate study.
The collector refuses to overwrite a frozen snapshot. A new collection will
require new labels and a new hash.
