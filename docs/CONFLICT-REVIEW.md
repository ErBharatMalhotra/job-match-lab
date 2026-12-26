# Source conflict and replay review

Three read-only Codex CLI reviews inspected the same frozen revision and prompt.
The [observed usage](../evidence/benchmarks/conflict-review-efforts.json) was
reconciled against local completed turns. Raw sessions remain private. This is
one run per effort, so differences do not establish a general ranking.

| Effort | Findings and disposition |
| --- | --- |
| Low | Adoption is transient and regrouping can change IDs. Replay now explicitly reapplies saved skills within the current scope and flags possible regrouping. |
| Medium | Oversized snapshots could look silently disabled. The dashboard explains the safe limit and offers no invalid snapshot. |
| High | Same-ID attribution changes, same-source conflicts and inconsistent displayed scope could mislead. Comparison now flags attribution changes, excludes ambiguous same-source observations and compares displayed assumptions. |

Replay preserves a local snapshot of skills and listing states. Applying skills
uses current settings and can fail if they exceed the current budget. It does
not restore the entire historical index or prove that two listings are the same
requisition. No resume or private transcript is included in this report.

Regression tests cover attribution, regrouping, scope inconsistency and
same-source observations. The browser check exercises saving and reapplying
the snapshot. The private reconciliation script requires the original local
sessions and is not expected to run on a clean checkout.
