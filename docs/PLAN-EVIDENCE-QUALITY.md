# Quality review and release checks

## Scope

This pass focuses on the existing decision workflow. The plan explanation
shows the detected cues already covered, the hypothetical additions and the
original listing for up to three distinct gaps. Examples come from the actual
plan results. The profile and recommendation algorithm remain unchanged.

## Checks and limits

| Area | Check | Limit |
| --- | --- | --- |
| Plan explanation | `npm test` and `node scripts/decision-ui-check.mjs` | Cue extraction can be incomplete. Examples illustrate gaps and do not predict hiring. |
| Judge walkthrough | `node scripts/judge-demo.mjs --screenshots` | Sample profile and changing feed data can yield different results. |
| Accessibility | `npm run test:a11y` | Automated scans cover selected states, including a mobile listing example. Manual assistive technology review remains open. |
| Plan correctness | `node scripts/validate-planner-independent.mjs` | Independent implementation checks 40 generated cases. |
| Generalization | `node scripts/evaluate-broad-validation.mjs --check` | The frozen synthetic scenarios overlap and do not establish human outcomes. |

For browser checks, build and start `npm run preview`. Set `APP_URL` to the
preview URL and `TEST_REFERENCE_TIME` to the index's `generatedAt` value.
Screenshots stay in `.evidence-private/quality-review/` or the private
walkthrough folder. CI runs the browser checks against the production build.

## Decision

Keep the existing broad validation results visible. On 342 comparable
overlapping scenarios the planner had 15 wins, 299 ties and 28 losses against
frequency first. The study cannot establish general superiority. No new
participant study or model comparison was conducted in this pass.
