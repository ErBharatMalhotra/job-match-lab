# Challenge improvement review

This review tracks the ten proposed improvements. Completion here refers to the
implemented or verified workflow, not a guaranteed judging score.

| Proposal | Evidence and remaining limits |
| --- | --- |
| Source Conflict Detector | Job details show explicit required, preferred and optional cue disagreements. [Indexed comparison](../evidence/benchmarks/source-conflicts.json) checks a pairwise reference. Possible matches may be different requisitions. |
| Decision Replay | Save a local snapshot and compare gained, lost and changed listing IDs in the decision dashboard. [Replay logic](../src/lib/decision-replay.js) and browser checks cover persistence and explicit skill reapplication. Scope and index changes can both affect results. |
| Counterfactual Lab | [Scenario comparison](../src/OpportunityScenarios.jsx) varies country, field, role and budget. Replay shows changes between snapshots. Neither establishes hiring probability. |
| Independent Benchmark | [Planner enumeration](../scripts/validate-planner-independent.mjs) and [conflict reference](../scripts/evaluate-source-conflicts.mjs) check calculations. They share extracted cues and cannot validate cue accuracy. |
| Codex Review Pipeline | [Proof audit](JUDGING-PROOF-AUDIT.md) links review findings to regressions. [Evidence collection](EVIDENCE.md) explains private capture and public review. |
| Model Decision Matrix | [Low/high review](LOW-HIGH-REVIEW.md), [repeated effort review](REPEATED-EFFORT-REVIEW.md), [continuity review](CONTINUITY-REVIEW.md) and [conflict review](CONFLICT-REVIEW.md) preserve the task-specific comparisons. Settings and token availability vary. |
| Eight-Stage Evidence Map | `node scripts/audit-judging-evidence.mjs --check` verifies the [stage map](../evidence/benchmarks/judging-evidence-map.json). Counts overlap across stages. Regenerate with `--write` after reviewing records. |
| Release Rehearsal | [Browser walkthrough](../scripts/persona-walkthrough.mjs) exercises three synthetic profiles. [Release readiness](RELEASE-READINESS.md) records production verification. |
| Failure Recovery Demo | [Feed diagnostics](../scripts/feed-diagnostics-check.mjs), [backup check](../scripts/workspace-backup-check.mjs) and [UX checks](../scripts/ux-check.mjs) exercise failures and recovery. |
| Originality Proof Report | [Market review](ORIGINALITY-REVIEW.md) and the comparison below describe overlap. No exclusive-feature or human-outcome claim is established. |

## Market comparison, 26 December 2026

[Jobscan](https://www.jobscan.co/job-search) describes matching and tracking.
[Teal](https://help.tealhq.com/en/articles/12060992-using-the-job-matcher) describes
job matching, and its [matcher](https://www.tealhq.com/tool/resume-job-description-match)
shows keyword evidence in a resume. [Huntr](https://huntr.co/product/resume-tailor)
describes keyword and responsibility matching. These features overlap with this
workspace. The proposed distinction is inspecting possible cross-source cue
disagreements alongside a budgeted listing-coverage plan and local replay.
Public descriptions do not prove that competitors lack this combination.

## Model and effort decision matrix

The [planner proof audit](JUDGING-PROOF-AUDIT.md) records one run per effort
with the default model requested and observed `gpt-6-luna` settings.

| Effort | Input tokens | Output tokens | Finding |
| --- | ---: | ---: | --- |
| Low | 91,044 | 772 | Coverage proof is limited to the defined scope. |
| Medium | 111,777 | 882 | Fractional tie-breaking needed review. |
| High | 140,557 | 1,065 | Found tie-breaking, tolerance and configurable-limit cases. |

These runs concern one planner task. The [repeated review](REPEATED-EFFORT-REVIEW.md)
and [continuity review](CONTINUITY-REVIEW.md) use other frozen tasks. Cached input
and reasoning output are subsets of the respective token totals. Higher effort
does not guarantee a better result on another task.

## Interpretation

The frozen index contains few explicit source disagreements. The detector
cannot infer a disagreement from an absent cue. Browser walkthroughs use
synthetic profiles and do not establish human usefulness. The score remains a
self-assessment until judging.
