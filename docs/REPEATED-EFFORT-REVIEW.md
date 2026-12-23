# Repeated effort review

On 23 December 2026, the same read-only planner prompt was run at low,
medium and high effort with gpt-6-luna. The baseline was commit 6a779ed.
Low and medium completed before the planner was edited. The first high run
overlapped edits and is excluded. High was repeated in a detached worktree
at the baseline commit. The [audit](../evidence/benchmarks/repeated-effort-audit.json)
matches completed CLI usage to local turn metadata.

The low review highlighted the distinction between additional coverage and
source resilience. The medium review highlighted the difference between a
fixed-plan extension and replanning with a larger budget. The baseline high
review highlighted deterministic mask ordering for equal-cost ties. Each
finding was checked with a regression test. The dashboard now shows the
source impact of the cheapest extension when source data is available.

This is a small review exercise. The earlier comparison used an earlier code
revision, so the two rounds do not isolate effort effects. Tool choices and
input tokens vary. Cached input and reasoning output are subsets of their
respective totals. These runs do not establish a generally superior setting.

To recheck the published metadata locally, run
`python scripts/reconcile-repeat-reviews.py --check`. The private CLI logs
and local Codex session logs are required. They remain outside Git.
