# Continuity review and effort comparison

Four sequential read-only Codex CLI runs reviewed revision
`0b0e8a66014eecf795215a9ec991b441183841e3` with the same prompt and
gpt-6-luna. The order was low, high, high, low. Requested settings and observed
local turn contexts were reconciled with CLI usage in the
[report](../evidence/benchmarks/continuity-repeat-review.json). Run
`python scripts/reconcile-continuity-reviews.py --check` with the private logs
available to repeat the metadata check. The prompt hash identifies the private
plan. Tool choices and input sizes differed between runs.

Both settings flagged check timestamps without a successful sighting and
ambiguous provider link names. Both high runs also flagged alternate scope
checks. Tests now reject missing sighting evidence and mismatched title or field
scope. Links include the role and company in their accessible names.

One high run identified a difference between primary-provider optimization and
observed alternate continuity. The interface now labels the primary-only goal
and explains that an alternate may already have been covered. This is a
disclosed limitation of the optimizer. It does not optimize alternate-aware
continuity. A low run noted ambiguous same-source grouping. We retain separate
rows when multiple same-source requisitions share a key because a matching title
does not establish which requisition an alternate represents.

These four runs are a small, task-specific comparison. They do not establish a
general advantage for either effort setting. Cached input and reasoning output
are subsets of input and output respectively. Raw logs remain private.
