# Coverage and recommendation validation

## Scope

The [coverage audit](../evidence/benchmarks/coverage-recommendation-audit.json)
uses a pinned public index revision. It counts grouped recent listings by field
and country, separating supported, unknown and restricted locations, detected
mentions, required cues and links. The task section also records the three
example role scopes. Run `node scripts/coverage-recommendation-audit.mjs --check`
with the pinned revision available locally.

These are counts of indexed observations. A country supported by a broad
worldwide label does not establish work authorization. Field and title rules
are heuristic. Low or zero counts are not evidence that a career has no jobs.

## Source verification

The [verification report](../evidence/benchmarks/indexed-recommendation-verification.json)
compares a bounded set of public feed responses with the pinned index. Of 120
matching IDs, 26 had the same description hash. Those versions produced 106
skill checks with zero missing extracted mentions or cue disagreements.
The other 94 could have changed or lacked a matching hash and are excluded
from same-version totals. Feed failures and counts are recorded separately.

This checks consistency with the fetched text and the same extractor.
It cannot establish that the extractor interpreted the text correctly.
The following selected editorial review illustrates that distinction.

| Listing and cue | Review |
| --- | --- |
| [Data Analyst](https://himalayas.app/companies/tort-experts/jobs/data-analyst), SQL | The qualifications describe strong SQL as important. This supports a skill suggestion for this example. |
| [Payment operations](https://remotive.com/remote-jobs/finance/relentlessly-curious-payments-operations-specialist-2091220), SQL | Appears in a list of alternative experience areas. The preferred cue does not establish an individual requirement. |
| Same posting, REST | Ordinary English usage appears in the description. The detected skill is not reliable evidence of a technical requirement. |
| Same posting, Bookkeeping | Appears in a colleague's title in background text. It does not establish a requirement for the applicant. |
| Same posting, Customer support | Refers to another team in a duty. It does not establish a standalone skill requirement. |

This is a small, selected assistant review, not independent human labeling or a
representative accuracy estimate. The task explorer now defaults to detected
required or preferred cues and lets users include broader mentions. Those cues
can still be wrong, so each result links to the source for inspection.

The collection script `node scripts/verify-indexed-recommendations.mjs` makes
bounded requests to existing public feeds and writes raw descriptions only
under the ignored private directory. It refuses to overwrite the private file.
Use `--replay-private` to verify the report against that saved collection.
The private file is not required for normal builds and is never committed.

## Coverage improvements and limits

The example role selector shows observed counts and defaults to the role with
the most available cue-backed options. It warns when data is sparse and offers
an explicit broader-mentions toggle. The scheduled Himalayas reader now
includes three targeted role queries within its existing 20-request budget.
These queries take effect on the next eligible scheduled sync. No increase in
live indexed coverage is claimed until that sync is verified.

The desktop/mobile checks `node scripts/first-steps-check.mjs` and
`node scripts/task-focus-demo.mjs` cover the flow. Automated checks and
screenshots cannot establish first-time human comprehension.
