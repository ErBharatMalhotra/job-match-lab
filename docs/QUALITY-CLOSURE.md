# Quality closure checks

## Planner verification

Use a separate exhaustive calculation over synthetic missing-skill sets.
Check both planning goals, provider fallback, fractional hours, budget limits
and the stability grid. Compare objective values, selected skills and covered
posting IDs. The existing 16-candidate limit remains explicit.

## Fresh cue study protocol

Freeze the matcher before collection. Use one public Greenhouse GET per board,
paced by at least two seconds, with no retry on errors. Attempt the fixed
boards in order: notion, hubspot, zapier, monday, doordash and lyft. Take up to
two remote-labelled posts per board in descending ID order. Exclude previously
indexed or reviewed titles and near duplicates within the sample. Record
failures and source links. Keep full descriptions private.

Label selected explicit required, preferred and mentioned cues from source text
before running the classifier. Record the rationale and ambiguous cases.
Report exact agreement and per-class precision/recall with denominators.
This is assistant labeling and a small convenience sample. It cannot establish
independent human accuracy or all-skill recall. Any later tuning makes this
sample a regression set.

The first pass returned only one usable posting after five boards returned
404. To obtain a larger sample, add a separately reported Himalayas supplement
before scoring. Use one paced search request for each fixed query, in order
data analyst, accountant, customer support, marketing specialist, product
designer, software engineer. Take up to two unseen postings per query.
Exclude prior study and indexed titles, URLs and duplicate text. Stop on
errors without retries. The public API requires attribution and limits reuse
for redistribution. Keep descriptions private and preserve source links.

The supplement exposed heading and example-list failures. Its original labels
and scores remain frozen. Post-scoring corrections are recorded separately.
Treat subsequent changes as development work. Freeze the revised matcher and
collect a separate follow-up using the fixed queries security analyst, customer
success, operations manager, frontend developer, financial analyst and teacher.
Use the same paced, no-retry method and exclude all earlier study titles and
URLs. Label before scoring. Report any remaining errors without further tuning.

## Release and evidence

Check the live index hash, recent observations, provider errors and refresh
policy. Review available session metadata and transcript coverage without
publishing raw chats. Regenerate the private PDF and check the 10 MB limit.
Record unavailable settings as unavailable.

## Results on 22 December

The exhaustive planner oracle checks 40 seeded fixtures and the stability
grid checks 1,000 points for both goals. These are synthetic correctness
checks of the implemented objective.

The first cue study agreed on 12 of 25 labels. Five labels were corrected
after scoring, giving 13 of 25 for the original classifier against corrected
labels. The revised classifier agrees on 25 of 25 development labels.
The separately collected follow-up agreed on 16 of 29 selected cues across
12 postings. Required recall was 5/13 and preferred recall was 0/4.
The sample was labeled by the assistant and is not a human validation study.
The follow-up exposed Spanish and Portuguese headings and HTML5/CSS3 aliases.
A subsequent development change improved agreement on these same labels
to 21 of 29. This is a regression result. A new independent sample is needed
to assess the revised matcher. Ambiguous qualification phrasing remains a
limitation.
Full source descriptions remain private. Reports retain labels and links.
The updated extraction affects newly processed descriptions. Existing stored
index cues are not retroactively recomputed.

The broad validation loss review found 28 scenarios below the frequency
baseline and 16 below the cheapest baseline. These contain 24 and 15 distinct
baseline-only postings respectively. Scenarios and postings overlap.
See the [loss analysis](../evidence/benchmarks/planner-loss-analysis.json)
for examples and source breakdowns.

The production index hash matched at 08:50 UTC. The scheduled refresh
at 08:49 UTC completed its preflight and skipped fetching because the
20-hour cooldown was active. The stored snapshot had two HTTP 403 source
failures. These do not establish job closure. Active-run protection now
also applies to primary refreshes.

The [telemetry audit](../evidence/benchmarks/telemetry-audit.json) matched
25 of the 55 records present at audit time to a unique completed local turn.
It found 21 without a recorded start and 9 without a unique match.
Existing shared-turn usage is counted once. Missing data remains unavailable.
The expanded private conversation appendix contains 32 matched turns and
194 visible messages. Four timestamped milestones could not be matched.
Later milestones without timestamps are summarized in the evidence records.

## Fresh confirmation after the December development study

Freeze the current matcher before collecting up to two unseen postings per
fixed query: technical writer, recruiter, supply chain analyst, nurse,
UX researcher and accountant. Pace requests by at least two seconds with no
retries. Exclude earlier study titles, URLs and near-duplicate descriptions.
Select explicit source cues before running the classifier. Record source links,
rationales, hashes and class denominators. Keep descriptions private.
Report disagreements without tuning on the confirmation sample. This remains
assistant labeling and cannot establish independent human accuracy.

The confirmation scored 12/27. Its errors informed additional heading, alias
and alternative-list changes, so it is now a development set. The revised
matcher is frozen for one further verification pass. Query project manager,
customer support specialist, data engineer, educator, marketing specialist
and compliance analyst using the same selection and pacing rules. Label
before scoring. The first candidate scored 12/25 against 14/25 for the
previous release on the verification labels. Two regressions involved
alternative support backgrounds. That candidate was rejected.

A narrower change handles common qualification headings and excludes
"excel at" and recruiting-fraud warnings from skill extraction. It scored
17/25 against the previous release's 14/25 on the same labels, with three
improvements and zero regressions in this sample. Because the labels informed
the fix, this is a development comparison. Fresh independent validation remains
open. The [comparison](../evidence/benchmarks/quality-targeted-comparison.json)
records individual outcomes. The rejected experiment is preserved in commit
28ab4f1. Existing stored index cues change on a subsequent successful sync.
