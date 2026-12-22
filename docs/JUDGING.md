# Challenge judging audit

The latest [proof audit](JUDGING-PROOF-AUDIT.md) records the three-effort
review, fixes, held-out transfer results and release checks. The
[90-second walkthrough](JUDGE-WALKTHROUGH.md) provides a short path through
the live product. These are evidence links for self-assessment.
The [broad validation](BROAD-VALIDATION.md) compares the planner with two
baselines on held-out postings and records the technical review findings.
The [source resilience study](SOURCE-RESILIENCE.md) tests the optional
source-loss goal and reports its limited two-provider sample.

See the [release readiness review](RELEASE-READINESS.md) for the latest
production index, source failures and automated user journey.

This is a self-assessment against the supplied form. It is not a judge score.

| Criterion | Evidence | Gap and next check |
| --- | --- | --- |
| Lifecycle coverage and depth (30) | [Evidence index](../evidence/EVIDENCE_PACK.md), [product plan](PRODUCT.md), [PR #1](https://github.com/ErBharatMalhotra/job-match-lab/pull/1) | All eight labels have records. Link each stage to decisions, outcomes and artifacts. Early planning evidence is retrospective. |
| Codex capability use and fit (25) | [AGENTS.md](../AGENTS.md), [skill](../.agents/skills/job-feed-audit/SKILL.md), [CI](../.github/workflows/ci.yml), [sync](../.github/workflows/sync.yml) | Shell, browser checks, skill creation, GitHub workflow and scheduled checks are recorded. GitHub `@codex review` was requested; no bot review was received on PR #1. Record 036 documents the feed audit skill in use. |
| Model and reasoning-effort discipline (20) | Local session telemetry records model, effort, timing and usage in the evidence index. | Recorded turns predominantly use medium effort. The [effort review](EFFORT.md) reconciles 29 historical turns. Inherited settings do not establish deliberate model comparisons. Before future tasks, record the intended setting, why it fits, actual observed setting, and outcome. Use deeper effort for difficult correctness reviews when available. |
| Working result and engineering craft (15) | 163 unit tests, production build, browser UX and automated accessibility checks, [CI](https://github.com/ErBharatMalhotra/job-match-lab/actions/workflows/ci.yml), [live app](https://job-match-lab.pages.dev/) | [Synthetic walkthroughs](USER-STUDY.md) pass. Human usability and manual screen-reader testing remain open. |
| Problem worth solving and originality (10) | Explainable skill cues, location uncertainty, freshness and a learning-hour budget over indexed postings across fields. [Feed coverage](../evidence/benchmarks/feed-coverage.json). [Skill review](../evidence/benchmarks/skill-review.json) | Strong overlap with existing products. The budget comparison now explains each skill and compares alternatives. Test whether it helps a job seeker make a better decision. Do not claim a unique market or validated hiring outcomes. |

## Market comparison, 20 December 2026

- [Teal](https://www.tealhq.com/tools/resume-builder) offers free resume creation, job tracking and basic matching, with limits on some advanced features.
- [Huntr](https://huntr.co/product/resume-tailor) offers resume tailoring and match scoring with a free allowance.
- [Epomio](https://epomio.com/tools/career-roadmap/) advertises a free roadmap using live job skill frequencies and learning resources. This is close to our skill-planning concept.
- These are provider descriptions. We have not independently tested feature parity or confirmed the absence of budget optimization elsewhere.

## Validation priorities

1. Compare half, current and double budgets in the simulator. Each selected skill shows the coverage lost if removed. The [snapshot evaluation](../evidence/benchmarks/learning-plans.json) compares 18 plans with a recursive oracle using illustrative profiles.
2. The [posting cue validation](HELDOUT-VALIDATION.md) records a fresh sample, baseline, label corrections and post-tuning results. Collect a new independently labeled sample to assess generalization.
3. If participants volunteer, observe whether they can select a learning plan and identify its supporting postings. Record consent and anonymized findings. Until then, report no user-study results.
4. Before submission, verify the live flow, evidence PDF, links and current telemetry. Do not manufacture activity or usage to fill the month.

See the [competition reference review](WINNER-ANALYSIS.md) for lessons from verified OpenAI Build Week winners.

See the [quality audit](QUALITY-AUDIT.md) and [decision dashboard](DECISION-PLANNER.md) for measured improvements and limitations.
