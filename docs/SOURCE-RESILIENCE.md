# Source-resilient planning

## Design and evaluation plan

The optional source-resilient goal maximizes the number of additional
detected listings remaining after removal of the most influential primary
provider. It breaks ties by total additional coverage, then lower hours.
The existing coverage goal remains the default. Both search the same top
16 missing skills. If fewer than two known providers contribute comparable
gaps, or a provider is unknown, use the coverage goal and explain the fallback.
Provider names do not imply independent data. Syndicated listings may overlap.

The indicator reports observed counts and the worst single-provider loss.
It is a sensitivity check over the current index, without a probability or
forecast of hiring success.

For a prospective check, freeze the existing index and the previous broad
study as training exclusions. Collect one bounded pass from Remotive and
RemoteCategory using the documented public endpoints. Remotive advises at
most four requests per day. RemoteCategory metadata is licensed CC BY 4.0
within its stated scope. Preserve links, attribution and normalization notes.
Exclude indexed and previously evaluated IDs, URLs and company/title pairs.
Keep descriptions private. Stop on provider errors and report them.

Compare source-resilient planning, the coverage goal, frequency-first and
cheapest-first under identical budgets and costs. Evaluate both total
coverage and the remaining coverage after the largest provider is removed.
Use fixed profiles, 20/40/80-hour budgets and both cue modes. Report sample
counts, source availability and losses as well as wins. This study measures
detected cues over synthetic profiles. Overlapping scenarios are correlated.
Do not tune on the prospective holdout.

Source documentation [Remotive](https://github.com/remotive-com/remote-jobs-api)
and [RemoteCategory](https://remotecategory.com/jobs-api/).

The initial pass yielded no new Remotive postings after exclusions and only
one usable provider. Before collecting supplemental data, add up to three
pages of [RemoteJobs.org](https://remotejobs.org/developers/api) (50 per page,
five seconds between requests). Preserve attribution and listing links.
Apply the same exclusions to the supplement. This addition addresses source
availability only and does not change the algorithm or scoring criteria.

## Results, 22 December 2026

The bounded pass received 13 Remotive, 300 RemoteCategory and 150
RemoteJobs.org records. Remotive contributed no new records. After exclusions
and a final conservative title check, 329 postings remained, 197 from
RemoteCategory and 132 from RemoteJobs.org. The latter API requests visible
attribution and intact application links. Its [terms](https://remotejobs.org/terms)
retain third-party rights. The fixture contains normalized metadata and
derived cues, with source links. Full descriptions remain private.

The [frozen fixture](../evidence/benchmarks/resilience-holdout-fixture.json)
and [report](../evidence/benchmarks/resilience-holdout.json) can be checked with
`node scripts/evaluate-resilience.mjs --check`. Exclusions include prior
indexed and study IDs, links, company/title pairs and a conservative title
filter. Sampling and pagination can introduce selection bias.

Of 720 overlapping scenarios, 168 had training and held-out gaps, covering
64 distinct held-out postings. Only 18 had gaps from two providers. Against
the coverage goal, the resilient goal had 2 wins, 164 ties and 2 losses on total
coverage. On remaining coverage it tied in all 18. Against frequency first,
remaining coverage had 4 wins and 14 ties. Against cheapest first it also
had 4 wins and 14 ties. Across total coverage, the resilient goal beat
frequency first in 19 scenarios, tied in 141 and lost in 8. It beat cheapest
first in 25, tied in 135 and lost in 8. These counts do not establish a
general advantage.
The source-resilient goal fell back in 12 evaluated scenarios.

RemoteCategory cues are title-only, while RemoteJobs.org may include
description cues. A provider can syndicate another provider's listings.
The scenarios share postings and are not independent observations.

## Observed provider continuity

The active plan also displays a separate continuity check for newly covered
listings. It counts a matching alternate only when its own link, recent
observation, supported location and nonempty selected-basis cues are available
and those cues are covered by the active plan. Older link-only snapshots and
unavailable observations do not qualify. Matching uses the same normalized
company, title and location key as grouping. Matching requisitions remain
unconfirmed and providers may syndicate one another.

The worst single-provider loss is calculated over the qualifying observations
for each grouped listing. Listings without qualifying primary evidence are
excluded and reported separately. This display does not change the primary-only
optimization objective or the benchmark results. Check the original links
before applying. Regression coverage includes stale, restricted, mismatched,
incomplete and uncovered observations and a production browser fixture.

The optional continuity comparison runs in a dedicated browser worker.
Users can cancel it, and it times out after 15 seconds without changing the
active plan. Changing the planning scope or indexed data discards stale results.
The production browser check covers successful adoption, cancellation and timeout.
