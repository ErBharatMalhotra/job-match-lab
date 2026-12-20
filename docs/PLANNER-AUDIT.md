# Fresh planner cue audit

On 20 December 2026, six paced Himalayas search requests returned 12 previously
unseen postings, two per query across data, accounting, support, marketing,
design and software. The collector excluded indexed and prior sample IDs and
duplicate descriptions. It requested the provider's `ai_training=hide` filter.
The private snapshot is excluded from Git.

The assistant labeled 29 selected skill cues before running the classifier.
[Frozen labels and source links](../evidence/benchmarks/planner-audit-cases.json)
record the snapshot hash. These labels include English and Portuguese postings,
and contextual or alternative skills can be ambiguous.

| Selected cues | Before | After |
| --- | --- | --- |
| Exact label agreement | 12/29 | 26/29 |
| Required cues correctly labeled | 4/19 | 16/19 |
| Mentioned cues correctly labeled | 3/5 | 5/5 |
| Missing cues correctly labeled | 5/5 | 5/5 |

The revised matcher recognizes additional qualification headings and Portuguese
requirements, and treats comma-separated alternatives conservatively. Three
required labels remain mentions. No preferred or optional labels were included
in this sample. The [baseline](../evidence/benchmarks/planner-audit-baseline.json)
and [revised results](../evidence/benchmarks/planner-audit-results.json) contain
per-cue outcomes and confusion counts.

This is a developer-labeled, nonrepresentative sample used for tuning. The
revised score is a regression result. It does not establish independent accuracy,
recall, job eligibility or generalization. On the older held-out regression set,
the adjudicated selected-cue count changed from 51/58 to 52/58.

## Reproduce

With the original private snapshot available, run
`node scripts/evaluate-planner-audit.mjs --snapshot <private-file> --output <report>`.
The evaluator checks the frozen hash. A new collection requires a new label
set and hash. `scripts/collect-planner-audit.mjs` takes an explicit new
`--output .evidence-private/<file>` path and refuses to overwrite it.
The app's index stores metadata and detected cues. Updated extraction rules
take effect as source descriptions are processed during the next sync.
