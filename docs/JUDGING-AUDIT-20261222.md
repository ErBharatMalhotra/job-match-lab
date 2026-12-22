# Judging audit — 22 December 2026

This is a self-assessment using the supplied 100-point rubric. The numbers are
judgment calls. Actual judges may score differently. The audit covers main at
c847ecd and the production checks below.

| Criterion | Estimate | Evidence and remaining gap |
| --- | ---: | --- |
| Lifecycle coverage and depth | 26/30 | All eight stages have linked decisions and outcomes in the [evidence index](../evidence/EVIDENCE_PACK.md). Early planning is partly retrospective. Some records lack turn telemetry. |
| Codex capability use and fit | 21/25 | Repository instructions, the feed audit skill, CLI reviews, browser automation, GitHub checks and scheduled sync have concrete uses. A requested GitHub bot review did not produce a response in the recorded review. |
| Model and reasoning-effort discipline | 15/20 | The [effort comparison](JUDGING-PROOF-AUDIT.md#effort-comparison) requested low, medium and high for one shared review task. Effective CLI settings were unconfirmed. Much desktop work inherited medium effort. |
| Working result and engineering craft | 13/15 | 170 tests and build passed. Live smoke, walkthrough and index hash passed. The [accessibility report](../evidence/benchmarks/accessibility.json) covers 16 automated states. Manual assistive technology testing remains open. |
| Problem worth solving and originality | 7/10 | The planner links learning budgets to inspectable postings and compares strategies. [Market overlap](ORIGINALITY-REVIEW.md) is substantial. [Broad validation](BROAD-VALIDATION.md) and [source resilience](SOURCE-RESILIENCE.md) show mixed results. Human usefulness and market uniqueness remain unproven. |
| **Total** | **82/100** | An estimate, with no guaranteed score or placement. |

## Evidence checks

- The pre-audit index contained 52 reviewed records. 34 reported medium
  desktop effort and 18 lacked observed effort. 35 records contained usage
  counters. Shared-turn usage is counted once. CLI requested effort is stored
  separately from effective settings.
- The [broad study](BROAD-VALIDATION.md) evaluated 342 overlapping scenarios
  across 170 distinct held-out postings. Against frequency first, the planner
  won 15, tied 299 and lost 28. Against cheapest first it won 36, tied 290 and
  lost 16.
- The [source-loss study](SOURCE-RESILIENCE.md) retained 329 postings. Only 18
  scenarios had gaps from two providers. The resilient and coverage goals tied
  on remaining coverage in all 18. This does not establish general superiority.
- Production returned HTTP 200, the [judge walkthrough](JUDGE-WALKTHROUGH.md)
  passed, and the deployed 2,299-posting index matched the repository hash.
  Two of twelve source checks in the stored snapshot returned HTTP 403.
  Freshness changes with time.
- The [PR 37 checks](https://github.com/ErBharatMalhotra/job-match-lab/pull/37)
  and [PR 38 checks](https://github.com/ErBharatMalhotra/job-match-lab/pull/38)
  passed before merge. The release proof is record 052.

## Highest-value remaining work

1. Before submission, check the actual form deadline, live URL, public repo,
   and the reviewed evidence file. Export the final pack near submission.
2. Obtain an independent review of a fresh, permission-compatible skill-cue
   sample if feasible. Preserve labels and disagreements. Existing studies
   use synthetic profiles and heuristic cues.
3. When a selectable setting is available, record the intended model and
   effort before a consequential task, then capture the observed setting and
   outcome. Avoid repeating trivial tasks to increase the record count.
4. Run a voluntary usability walkthrough or manual accessibility check if
   possible. Until then, report automated coverage and the missing human
   evidence plainly.

## Reproduce

Run `npm test`, `npm run build`,
`node scripts/evaluate-broad-validation.mjs --check`,
`node scripts/evaluate-resilience.mjs --check` and
`node scripts/verify-live-index.mjs --once`. The live index can change after
a scheduled refresh. Use the [walkthrough](JUDGE-WALKTHROUGH.md) for the demo.
