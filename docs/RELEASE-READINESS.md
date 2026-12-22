# Release readiness review

## Production and feeds

The [21 December refresh](https://github.com/ErBharatMalhotra/job-match-lab/actions/runs/50842334183)
advanced the index to 16:09 UTC. It contained 2,299 indexed records, of which
963 were recent at generation time. Ten sources succeeded and two returned
HTTP 403. The live index verification reported a matching SHA-256. These counts
change as observations age.

Arbeitnow UK and RemoShift retained their previous observations with the
existing uncertainty labels. The official [Arbeitnow API guidance](https://www.arbeitnow.com/blog/job-board-api)
documents the UK feed. Its [API terms](https://www.arbeitnow.com/terms)
require a link back and give no availability guarantee. [RemoShift's API guidance](https://remoshift.com/developers)
requires links to detail pages and credit, and specifies a limit of 60 requests
per minute per IP with hourly data refreshes.

The scheduled reader uses bounded pages and the existing refresh cooldown.
The cause of the 403 responses is unconfirmed. Keep the failure visible and
allow the next eligible scheduled refresh to retry. Seek provider guidance if
the blocks persist. No alternate access route was introduced.

## User journey

The production walkthrough used three synthetic profiles for India, the US and
the UK. All 15 steps passed, covering profile setup, finding and saving a role,
resume editing, application status persistence and budget comparison.
The automated walkthrough does not measure human comprehension or satisfaction.
See [workflow validation](USER-STUDY.md) for the human study approach.

## Judging review

The eight lifecycle stages have reviewed records in the evidence index.
Repository instructions, the feed audit skill, browser checks and scheduled
workflows provide examples of capabilities used for specific tasks.
Model and effort metadata are recorded where observed. Historical turns
predominantly used inherited medium effort, which limits comparisons between
settings. The [judging audit](JUDGING.md) describes the evidence and remaining gaps.

The skill simulator links changes in detected coverage to indexed postings and
compares learning budgets. The [decision planner](DECISION-PLANNER.md) and
[validation reports](HELDOUT-VALIDATION.md) describe its assumptions and limits.
Originality and hiring outcomes remain unproven. A voluntary human walkthrough
and independent cue labels would provide additional evidence.

## Submission

Generate the evidence index after reviewing records. The private PDF draft
can include the available visible conversation appendix. Review it for personal
information before uploading. The form accepts one file up to 10 MB.
The workshop date supplied in chat was 19 December. Confirm the year and the
form's deadline before submitting.
