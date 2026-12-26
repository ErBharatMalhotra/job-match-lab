# Competitor and task guidance review

## Public feature review, 26 December 2026

| Product | Documented overlap | What remains unverified |
| --- | --- | --- |
| [Jobscan Autopilot](https://www.jobscan.co/autopilot) | Resume-based job ranking, tailoring and tracking | Cross-provider cue disagreements and budgeted multi-listing plan replay |
| [Teal](https://help.tealhq.com/en/articles/12060992-using-the-job-matcher) | Job matching, missing keywords and tracking | The same source comparison and plan replay workflow |
| [Huntr](https://help.huntr.co/en/articles/12241684-job-match-score) | Explainable qualification and responsibility matching, resume tailoring | The same multi-listing planning and source comparison |
| [Epomio](https://epomio.com/tools/career-roadmap/) | Live posting skill counts, resume gaps and free learning roadmaps | The same cross-provider disagreements and replay |
| [Listedwork](https://listedwork.com/tools/skills-gap-analysis/) | Editable learning estimates and a skills plan | The same indexed multi-listing comparison and source replay |
| [CareerPhases](https://www.careerphases.com/) | Advertises task-level AI exposure, career scenarios and learning plans | The exact combination with source-linked remote listing coverage |

These are public product descriptions. An unverified feature is not evidence
that a competitor lacks it. Authenticated workflows and internal algorithms were
not tested. In particular, AI career guidance and learning plans already exist.
The defensible claim is the specific inspectable workflow in this project.

## Research and implementation boundaries

The [ILO update](https://www.ilo.org/publications/generative-ai-and-jobs-2025-update)
assesses potential task exposure, not a prediction that a particular worker
will lose a job. The [OECD measure](https://www.oecd.org/en/publications/the-oecd-ai-exposure-measure_f3da0f0a-en.html)
also distinguishes capabilities and actual adoption.

The optional task explorer uses three illustrative occupations and links to
their O*NET descriptions. The task-to-skill associations and suggested title
patterns are Job Match Lab editorial choices. US occupational descriptions do
not establish remote eligibility or AI exposure in another country.
Users choose which task to imagine AI assisting. The other task's missing
skills are ranked by detected mentions in matching recent postings. This is a
learning prompt, not a validated measure of task competence or automation risk.
AI assistance never adds a confirmed skill to the profile.

## Attribution

This page includes adapted information from the O*NET 31.1 Database by the
U.S. Department of Labor, Employment and Training Administration (USDOL/ETA),
used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
O*NET® is a trademark of USDOL/ETA. Job Match Lab paraphrased and selected
occupational examples and added its own skill links and title patterns.
USDOL/ETA has not approved, endorsed, or tested these modifications.
See the [database license](https://www.onetcenter.org/license_db.html) and
[database description](https://www.onetcenter.org/database.html).

## Reproducible case

Run `node scripts/task-focus-case.mjs --check` with the pinned Git revision
available. The [case report](../evidence/benchmarks/task-focus-case.json)
uses a synthetic US profile and a historical index. Project management has
two comparable listings and the two assumptions produce different top
suggestions. Management analysis has three listings. Business intelligence
has none. These small counts cannot establish market-wide demand or AI safety.

## Judge demonstration

Open [Start here](https://job-match-lab.pages.dev/#start), use the sample or
review a profile, and expand **Explore a career task with AI assumptions**.
Choose a role and change the task AI is assumed to assist. Inspect the
suggested skill links and the small-sample warning. Then open **Explore
learning options** to show the budget planner and its evidence.

For a repeatable desktop and mobile check, run `node scripts/task-focus-demo.mjs`
against a preview server. It uses a synthetic profile and the loaded index.
Set `TEST_REFERENCE_TIME` to the index generation time for a historical
rehearsal. The script does not establish human usability.
