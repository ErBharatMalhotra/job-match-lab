# Judging proof audit

## What changed

The planner's budget and tie comparisons now use integer units of one
ten-billionth of an hour. Inputs are rounded to ten decimal places. This
prevents floating-point addition and the former tolerance from changing
the selected plan. The next-step display also flags extensions beyond the
1,000-hour configurable limit.

The [regression tests](../tests/decision.test.js) cover fractional costs,
strict budgets, decimal addition and the limit. The independent
[enumeration](../scripts/validate-planner-independent.mjs) checks 40 cases.
Coverage proof concerns the number of postings. Minimum hours are guaranteed
within the candidate pool.

## Effort comparison

Three read-only Codex CLI runs used the same prompt and planner code, with
the default model requested. Each setting was run once. The CLI reported
usage. The local turn contexts confirm gpt-6-luna and low, medium and high
effort respectively. The matching usage fields agree with the CLI events.
The private pre-run plans and raw logs remain outside Git. The
[reconciliation report](../evidence/benchmarks/cli-effort-audit.json) records
the observed settings. Run `python scripts/reconcile-cli-reviews.py` to check
the local logs again. Those logs are required for this private verification.

| Requested effort | Input | Cached input | Output | Reasoning output | Outcome |
| --- | ---: | ---: | ---: | ---: | --- |
| Low | 91,044 | 74,308 | 772 | 322 | Identified the documented limit of global cost optimality. |
| Medium | 111,777 | 96,441 | 882 | 382 | Found the fractional tie-break case. |
| High | 140,557 | 115,586 | 1,065 | 569 | Found the tie-break, budget tolerance and configurable-limit cases. |

Cached input is included in input and reasoning output is included in output.
This small comparison cannot establish a general advantage for any setting.
The actionable findings were addressed with regression tests and checked
against the implementation.

## Usefulness checks

The [source-transfer report](../evidence/benchmarks/source-transfer.json)
trains on other primary sources and evaluates on each of the three largest
sources in a frozen grouped snapshot. Remote First Jobs is excluded from
the study fixture because its redistribution conditions are restrictive.
Of 60 overlapping scenarios, 16 had comparable gaps. The planner beat the
frequency baseline in 1, tied in 15 and lost in 0. The other 44 lacked data.

The [fresh report](../evidence/benchmarks/fresh-transfer.json) tests plans
trained on the frozen index against 11 new, ID-disjoint Himalayas postings.
The collector made six bounded requests and excluded indexed titles and IDs.
Of 96 overlapping scenarios, 4 had comparable gaps. The planner beat the
baseline in 2 and tied in 2. All four concern one UK marketing posting at
two budgets and two cue modes. The other 92 lacked comparable gaps.

Both studies use synthetic profiles and illustrative costs. The baseline
selects frequent missing skills within the same budget. The counts measure
coverage of detected cues. The samples do not establish human usefulness,
general market superiority or hiring outcomes. Source and title filtering
can miss related postings. The frozen fixtures preserve source links and
derived metadata, with raw descriptions held privately.

Run the public checks with

~~~powershell
node scripts/evaluate-source-transfer.mjs --check
node scripts/evaluate-fresh-transfer.mjs --check
~~~

To collect a separate sample, use
`scripts/collect-planner-audit.mjs --output .evidence-private/<new-file>.json`
and then `scripts/freeze-fresh-transfer.mjs <private-file> <new-fixture>`.
Review the fixture, source conditions and selection before publishing.
The existing reports use their frozen fixtures and do not require network access.

## Release verification

- 163 unit tests and the production build passed.
- Browser checks passed for desktop and mobile workflows, privacy, failure
  recovery, decision views and three synthetic walkthroughs.
- Automated accessibility scans found no violations in the 15 selected states.
  Manual assistive technology testing remains open.
- The live smoke check returned HTTP 200 and the deployed index hash matched
  the local snapshot at the time of the check.
- The [judge walkthrough](JUDGE-WALKTHROUGH.md) ran on the preview and live site.

After [PR 33](https://github.com/ErBharatMalhotra/job-match-lab/pull/33)
merged with both quality checks passing, the new production asset was observed
at 06:45 UTC on 22 December 2026. Live smoke, walkthrough, synthetic resume
privacy and index hash checks passed. The requested Codex bot review had no
response at the time of verification.

## Lifecycle and capability evidence

| Stage | Evidence |
| --- | --- |
| Understand | [Product scope](PRODUCT.md) and [market comparison](ORIGINALITY-REVIEW.md) |
| Plan | [Effort policy](EFFORT.md) and the pre-run decisions described above |
| Build | [Planner implementation](../src/lib/decision.js) and [dashboard](../src/App.jsx) |
| Test | [Regression tests](../tests/decision.test.js) and the two transfer reports |
| Review | Three CLI reviews, followed by reproducible checks of their findings |
| Document | This audit and the reviewed [evidence index](../evidence/EVIDENCE_PACK.md) |
| Ship | [Live site](https://job-match-lab.pages.dev/) and production smoke check |
| Automate | [CI](../.github/workflows/ci.yml) checks the frozen reports on each change |

The [feed audit skill](../.agents/skills/job-feed-audit/SKILL.md), browser
checks and scheduled refresh workflows have separate evidence in the index.
An unavailable Codex PR bot or absent response cannot be counted as a review.
