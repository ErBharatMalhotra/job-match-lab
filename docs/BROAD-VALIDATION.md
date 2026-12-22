# Broad planner validation

## Protocol

Train on the frozen grouped index in
`evidence/benchmarks/source-transfer-fixture.json`. Collect one bounded pass
from the public Himalayas browse API and Jobicy cursor feed. Use up to 12
Himalayas pages of 20 and 3 Jobicy pages of 100, with pauses between requests.
Stop a provider on errors or rate limits. Preserve failures and do not retry
immediately. Exclude indexed IDs, URLs, matching company/title pairs and
previous study titles. Deduplicate the new sample by company/title.

Evaluate the predefined fields, countries, required and mention modes, and
20, 40 and 80 hour budgets. Compare the planner with frequency-first and
cheapest-first greedy baselines using identical illustrative costs and
training data. Use both uniform and varied costs. Score complete detected
missing-skill sets on the held-out postings. Report better, tied, worse and
insufficient cases, plus distinct postings and source coverage. Scenarios
share postings and cannot be treated as independent observations.

The sources require attribution. The fixture retains original links and
source names. See the [Himalayas API](https://himalayas.app/docs/remote-jobs-api)
and [Jobicy API terms](https://jobicy.com/jobs-rss-feed). Jobicy documents
derived skill analysis and retention. Raw descriptions remain private.
The study measures heuristic cue coverage. It cannot establish eligibility,
learning time, human usefulness or hiring outcomes.

The protocol is fixed before collection. Do not tune the planner against this
sample and report the same results as a new holdout.

## Results

The bounded pass received 240 Himalayas and 300 Jobicy records. After indexed
and duplicate checks, 426 remained. A post-collection audit of earlier study
snapshots excluded six more matching titles, URLs or IDs, leaving 420.
The [frozen fixture](../evidence/benchmarks/broad-validation-fixture.json)
contains attribution links and derived cues. The original snapshot is private.

The [report](../evidence/benchmarks/broad-validation.json) evaluates 720
overlapping scenarios. 342 had comparable gaps and 378 had insufficient data.
The evaluated scopes contain 170 distinct postings across ten fields and six
countries. Results below compare the number of fully covered detected gaps.

| Baseline | Planner better | Tied | Planner worse |
| --- | ---: | ---: | ---: |
| Frequency first | 15 | 299 | 28 |
| Cheapest first | 36 | 290 | 16 |

The planner did not consistently outperform frequency ranking on unseen
postings. A plan optimized on indexed postings can generalize poorly.
The report includes source-specific results and IDs for covered postings.
The app's strategy comparison lets users inspect differences on their current
scope. It does not use the holdout to tune recommendations.

The frozen fixture includes company/title metadata and hashed exclusion
manifests for indexed IDs, URLs, company/title pairs and prior-study matches.
The evaluator checks these manifests and applies the same freshness rule to
training and held-out rows. Prior-study snapshot hashes are recorded. The
private snapshots are needed to independently verify those historical
manifests. Related postings with different titles or companies can still pass
the checks.

## Technical review

A separate read-only Codex CLI session reviewed the implementation and
evaluation. It found a cleared budget temporarily defaulting to 40 hours,
missing provider labels on comparison links, inconsistent freshness checks
and limited public verification of exclusions. The budget, attribution,
freshness and frozen provenance checks were corrected and have regression
tests. The planner searches up to 16 candidates while the baselines rank all
detected skills. This difference remains visible in the UI and report.

The review was performed by another model session, with no human adjudication.
The requested effort was high. Effective settings were not confirmed by the
CLI events. Findings were checked against the code and tests.

## Release verification

[PR 35](https://github.com/ErBharatMalhotra/job-match-lab/pull/35) merged
after both quality checks passed. The new production asset was observed at
07:32 UTC on 22 December 2026. The live walkthrough, smoke, privacy and index
hash checks passed. The requested GitHub Codex bot review had no response at
verification time. The separate CLI review is recorded above.

Run `node scripts/evaluate-broad-validation.mjs --check` to reproduce the
report from the frozen fixture. Recollection is a separate study. Preserve
the previous fixture and report when starting one.
