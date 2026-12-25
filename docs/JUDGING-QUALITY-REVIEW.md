# Judging quality review

## Evidence-based estimate

This is a subjective self-assessment against the supplied rubric. Official
judges may score differently. The previous 86-point estimate remains in
[the earlier audit](JUDGING-AUDIT-20261223.md).

| Criterion | Estimate | Basis and remaining uncertainty |
| --- | ---: | --- |
| Lifecycle coverage and depth | 28/30 | All eight stages have reviewed records. Fresh validation, release checks and accessibility results are traceable. Some early records are retrospective. |
| Codex capability use and fit | 23/25 | Repository guidance, CLI reviews, browser checks and CI each have a concrete role. An earlier bot review had no observed response. |
| Model and reasoning-effort discipline | 18/20 | Two models reviewed one frozen revision at medium effort twice each. A separate continuity review repeated low and high effort on another fixed revision. Observed settings and usage were reconciled. These task-specific runs do not establish general model or effort superiority. |
| Working result and engineering craft | 15/15 | Unit, build, browser and production checks passed. Regression coverage includes simulator state, skill signals, source-specific freshness through job details and saved application actions, geography, decimal budgets, search normalization and field classification. Narrator Speech recap verified selected announcements. Broader screen-reader and human usability evidence remains open. |
| Problem worth solving and originality | 8/10 | The product now supports version-aware local listing corrections and a reproducible source-versus-review coverage comparison. Jobscan, Teal, and Huntr document per-job keyword exclusion or ignores. The multi-listing workflow is a feature-combination distinction, not proven uniqueness. Human usefulness remains untested. |
| **Total** | **92/100** | Estimate only, with no placement or score guarantee. |

The listing-review feature and competitor evidence were updated on 24 December.
The estimate increased to 92 after independently reproducing and fixing
high-impact simulator, skill-cue and source-freshness defects and completing a
same-revision model review. The competitor scan is not exhaustive and the
project still lacks human usability evidence. Free tiers from Teal, Jobscan and Huntr also exist, so
“free” alone is not a defensible originality claim.

## Verification

- [CLI effort audit](../evidence/benchmarks/cli-effort-audit.json) reconciles
  observed model and effort with matching usage fields from local completed turns.
- [Repeated effort review](REPEATED-EFFORT-REVIEW.md) adds a fixed-baseline
  round and records the excluded overlapping run and remaining limitations.
- [Planner adoption review](ADOPTION-REVIEW.md) compares two observed models
  at medium effort on the same code. Both found stale results. The findings
  were addressed with regression checks. One run per model limits conclusions.
- The [judge walkthrough](JUDGE-WALKTHROUGH.md) now checks explicit adoption
  and restoration of a broader plan on the indexed sample.
- The planner now explains source impact for the cheapest fixed-plan extension.
  Import status remains mounted for assistive technology during updates.
- [Quality pass](QUALITY-PASS-20261223.md) documents broader planner search,
  data safeguards, measured performance and remaining validation limits.
- [Keyboard checks](../evidence/benchmarks/keyboard-accessibility.json) cover
  dialog focus, disclosure, source links, mobile navigation and the field filter
  using Chromium's accessibility tree. A CI failure exposed a focus restoration
  timing issue. The dialog preserves its return target across effect re-runs and
  the test waits for restoration. The separate live Narrator recap verifies only
  selected announcements. Human usability measurement remains open.
- [Originality review](ORIGINALITY-REVIEW.md) includes current public product
  descriptions and a reproducible selected in-sample trade-off.
- [Listing signal review](LISTING-SIGNAL-REVIEW.md) adds local, version-aware
  corrections shared by the explorer and planner. Browser checks cover
  persistence, changed listings and reset. Corrections remain self-reported.
- [Originality review](ORIGINALITY-REVIEW.md#listing-review-comparison-24-december-2026)
  now compares this workflow with current official Jobscan, Teal, Huntr and
  Indeed descriptions. The feature-combination distinction is an inference,
  not an exclusive-functionality claim.
- The [listing review reference study](../evidence/benchmarks/listing-review-validation.json)
  checks 300 synthetic scenarios against a separate fixture calculation and
  the planner. It records gains and losses. It provides no human outcome data.
- [Adversarial review regressions](../evidence/benchmarks/model-review-repeatability.json)
  cover simulator state loss on clock refresh, false required-skill cues,
  source-specific alternate freshness, formal country-name lists, state-code
  ambiguity, decimal budgets, normalized saved-search queries and the indexed
  video-editor field. Browser checks exercise the timer and source-freshness
  paths against a production build. The selected source's URL and observation
  remain consistent in the detail view, and skill cues identify their indexed
  source. The saved application and application kit retain the selected
  provider URL while using the canonical role key for deduplication.
- [Source and application edge review](../evidence/benchmarks/source-flow-review-repeatability.json)
  adds a second frozen-revision review with seven unique findings. Five were
  directly reproduced in the read-only review and two were traced through
  handlers and persistence. Unit and production-preview browser regressions
  cover all seven paths. The review adds
  engineering validation and does not increase the originality or user-value
  estimate. Model agreement on a code defect is not evidence of user demand.
- Resume studio now shows which target-job skill names appear in the user's
  experience bullets, appear only in the skills list, or have no recognized
  text match. The browser check preserves the literal bullet excerpt and makes
  no skill-proficiency or hiring claim. Teal and Huntr already expose per-job
  resume keyword evidence, so this is an integration improvement rather than
  a uniqueness claim. User usefulness remains untested.
- The panel follows current draft selection and wording changes. It identifies
  edited claims for review and master experience absent from the draft. Browser
  checks cover both transitions and expanded desktop and mobile accessibility.
- Account-service failures now expose a retry and distinguish temporary outage
  from provider setup. Browser checks cover recovery and identity-scoped reload.
- Job search and saved searches now match all query words across indexed fields,
  normalize accents and word order, and deduplicate equivalent searches.
  Browser checks cover cross-field matching and reordered saved queries.
- Single-word skill searches now respect word boundaries, so Java excludes
  JavaScript and SQL excludes PostgreSQL unless the term appears separately.
  The stored-index comparison measures result counts, not search precision.
- Listing review now exposes the disclosure relationship and action-specific
  polite status messages. The production-preview browser check verifies the
  status text and panel state. A live Windows Narrator Speech recap included
  the page title, skip link, field-filter label and selection, and expanded
  feed-health control. This verifies those selected announcements, not every
  page state. Recorded audio and human usability remain unverified.
- Backup and accessibility milestones 101 and 102 now have reconciled
  completed-turn model, effort and usage records. Both used inherited medium
  effort. This does not establish the effect of changing effort.
- [Fresh validation](FRESH-QUALITY-VALIDATION.md) includes losses and ties.
- The private PDF review draft uses the reviewed appendix and candidate metadata inventory, as described in [evidence collection](EVIDENCE.md). Review it for privacy and the 10 MB limit
  before upload. Unmatched turns and missing metadata remain explicit.

## Open items

Broader screen-reader coverage and a consent-based human walkthrough remain
open. The synthetic and keyboard checks do not establish user satisfaction.
The model and effort comparisons cover small sets of runs on specific tasks and cannot establish which model is best. The final submission needs a fresh evidence export and manual privacy
review near the deadline.

The decision dashboard also compares the current plan with a plan optimized
under simultaneous upper learning-hour estimates. The browser saves explicit
bounds and shows gained and lost listings. Independent enumeration checks
synthetic fixtures. This adds a decision aid with explicit assumptions and
does not establish a unique market feature or measured learning outcomes.


## Continuity and release evidence, 25 December

The [observed continuity audit](../evidence/benchmarks/observed-resilience-audit.json)
compared 18 indexed scenarios. Twelve had sufficient provider evidence and
none improved the worst-provider-loss count over the primary-provider plan.
This does not establish a user benefit. The optional comparison remains
explicit and does not change the default plan.

The [source resilience notes](SOURCE-RESILIENCE.md) describe the cancellable
browser worker. The production browser check exercises successful adoption,
cancellation and timeout. The release passed 384 unit tests, a production
build and deployed asset verification. These checks support engineering craft
and lifecycle evidence. They do not justify an originality score increase.

## Latest review and restore checks

The [ATS review](QUESTION-BANK-ATS.md#review-of-claim-context) compares low and
high effort on one frozen revision. The [curated regression](../evidence/benchmarks/ats-context-regression.json)
improved from 3 to 14 passing cases out of 14. Cases were selected from the
review findings and do not estimate overall resume accuracy.

The backup browser check also restores a legacy listing without skill metadata
and opens Resume studio. The current release passed 395 unit tests, the
production build and deployed asset verification.

These checks strengthen engineering and review evidence. The 92/100 estimate
remains subjective. The model comparison has one run per effort, and neither
the regression suite nor synthetic walkthroughs establish human usefulness
or market uniqueness.
