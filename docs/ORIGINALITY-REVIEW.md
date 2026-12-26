# Originality and usefulness review

The [updated competitor and task review](COMPETITOR-TASK-REVIEW.md) includes
additional overlapping products and the limits of the optional task comparison.

## Market comparison

Provider descriptions reviewed on 22 December 2026:

- [Teal](https://help.tealhq.com/en/articles/12060992-using-the-job-matcher) offers job matching to free and paid users. [Resume builder](https://www.tealhq.com/tools/resume-builder) includes tracking and tailoring.
- [Huntr](https://help.huntr.co/en/articles/12241684-job-match-score) describes matching qualifications and skills to a resume. Its [application hub](https://help.huntr.co/en/articles/14367332-application-hub-and-packets) bundles application documents.
- [Epomio](https://epomio.com/tools/career-roadmap/) describes skill roadmaps based on live posting counts.
- [Listedwork](https://listedwork.com/tools/skills-gap-analysis/) describes learning hour estimates and a plan within a time budget.
- [Indeed Skills Map](https://www.indeed.com/skillsmap) visualizes demand by location and skill.

These descriptions overlap substantially with our product. The proposed
distinction is comparing alternative combinations under a user budget and
showing the specific indexed postings and limits behind the result. Full
feature parity and competitors' internal algorithms were not independently tested.

## Comparative calculation

Run `node scripts/evaluate-usefulness.mjs` to reproduce the
[snapshot report](../evidence/benchmarks/usefulness-comparison.json).
Five synthetic profiles, two cue modes and three budgets give 30 scenarios.
The planner exceeded a frequency ranked baseline in 7 and tied in 23.
Both use a fixed 20 hour estimate per skill. Zero affordable skills at the
10 hour budget naturally produces ties. The baseline is a simple heuristic
and shares the same extracted cues. This measures detected coverage only.

No human participants were recruited. The calculation cannot establish
comprehension, actual learning time, hiring outcomes or market uniqueness.
The [voluntary walkthrough protocol](USER-STUDY.md) can collect anonymous
feedback when participants are available.

## A reproducible decision example

The [trade-off report](../evidence/benchmarks/planner-tradeoff.json) uses a
selected Australian technology profile, a 40-hour budget and the frozen
source-transfer index. The coverage plan adds two listings in 35 hours, both
from one provider. The source-sensitive plan adds two in 40 hours across two
providers. Removing the largest provider leaves zero and one respectively.
The report links the original listings and shows the hypothetical gaps.

This example was selected after inspecting the data. It illustrates the
interface and the trade-off within the training snapshot. The separate
[fresh validation](FRESH-QUALITY-VALIDATION.md) and [source study](SOURCE-RESILIENCE.md)
show mixed results. Provider labels can overlap through syndication.
Run `node scripts/explain-planner-tradeoff.mjs --check` to reproduce it.

The public descriptions were checked again on 23 December 2026.
[Teal](https://help.tealhq.com/en/articles/12060992-using-the-job-matcher)
shows matching resume keywords and offers limited free keyword visibility.
[Huntr](https://help.huntr.co/en/articles/12241684-job-match-score) describes
weighted qualifications, responsibilities and keywords for a posting.
[Listedwork](https://listedwork.com/tools/skills-gap-analysis/) describes
occupation-based skill levels, editable hours and a learning schedule.
[Indeed Skills Map](https://www.indeed.com/skillsmap) compares skill demand
across sectors and US regions. These overlap with parts of this product.
The example demonstrates our specific combination of budgeted listing coverage,
provider-loss sensitivity and linked explanations. It does not establish
exclusive functionality or superior outcomes across these products.

## Listing-review comparison, 24 December 2026

The local review flow was compared with current first-party descriptions:

- [Jobscan's Match Report](https://www.jobscan.co/video-resume-match-report)
  lets a user exclude a skill considered irrelevant from an individual resume
  match report. That overlaps with correcting an extraction result. Its page
  describes one job/resume report.
- [Teal's Job Matcher](https://help.tealhq.com/en/articles/12060992-using-the-job-matcher)
  permits ignoring an individual keyword while matching a resume to a job.
- [Huntr's qualification matching](https://help.huntr.co/en/articles/11031087-responsibility-qualifications-matching)
  extracts qualifications and responsibilities from one job description and
  offers controls to ignore or improve them in a tailored resume.
- [Indeed Skills Map](https://www.indeed.com/skillsmap) presents skill demand
  by US geography and category, which overlaps with market-level skill
  exploration, but uses aggregate demand.

## Free-tier positioning, checked 24 December 2026

“Free competitors have no useful matching” would be inaccurate:

- Teal's [feature comparison](https://help.tealhq.com/en/articles/9530153-teal-vs-teal)
  lists unlimited job tracking and the top five job-description keywords for
  the free tier. The full keyword list and custom keywords are in Teal+.
- Jobscan's [plan page](https://app.jobscan.co/plan) lists five free resume
  scans monthly alongside a free job tracker, resume builder and resume
  manager. Its [resume-builder page](https://www.jobscan.co/resume-builder)
  advertises free resume creation and downloads.
- Huntr's [plan guide](https://help.huntr.co/en/articles/10714568-plan-types-and-pricing)
  lists a Basic tier with up to 100 tracked jobs and basic matching, while
  advanced matching and insights are Pro features.

The defensible positioning is that Job Match Lab's indexed remote listings,
what-if skill coverage, local per-listing corrections and application workspace
are free in this project, with no required paid AI API. That is a coherent
value proposition, not proof that every comparable feature is paywalled
elsewhere. Feed reuse terms and source gaps also limit the index.

These pages show that per-job keyword exclusion, tailoring, and aggregate
skills exploration already exist. They do not establish that this product's
interaction is unique. The narrower distinction is that a user correction is
stored locally against an observed listing version, then used by this indexed
job explorer, skill simulator, and fixed-plan source-versus-review coverage
comparison. Changed listing evidence deactivates the correction. This is a
feature-combination claim inferred from a selected set of public descriptions,
not an exhaustive market search or proof of exclusive functionality.

## Resume evidence check, 24 December 2026

Resume studio now compares each target posting's recognized skills with the
user's skills list and supplied experience bullets. It displays matched bullet
text and separates a skills-list-only mention from a missing text match. The
check is local, rule-based and makes no proficiency or hiring claim.

This workflow overlaps with existing products. [Teal's Job Matcher](https://help.tealhq.com/en/articles/12060992-using-the-job-matcher)
shows included and missing job keywords and can navigate to their resume text.
[Huntr's Job Match Score](https://help.huntr.co/en/articles/12241684-job-match-score)
describes semantic matching with explanations tied to resume content. The new
panel does not establish exclusive functionality. Its product value is the
connection between user-authored bullet evidence, source-linked skill cues,
and the existing what-if comparison over indexed postings. This is a
feature-combination hypothesis. No user study or hiring outcome has validated
its usefulness.

## Application receipts and listing changes, 24 December 2026

[Jobscan](https://www.jobscan.co/job-tracker) describes storing the resume and
cover letter sent with each application. [Teal](https://help.tealhq.com/en/articles/14435727-how-to-track-your-job-applications)
recommends saving the full job description, and [Huntr](https://huntr.co/product/job-tracker)
describes storing documents and activity. These overlap with application
receipts. Job Match Lab stores user-confirmed submitted text locally and offers
a separate comparison against a recent observation of the same provider
listing. Its receipt is a text copy and cannot verify the actual submission.
The selected public pages do not establish whether competitors offer the same
combined workflow. No exclusivity or user-outcome claim is made.

## Market refresh, 25 December 2026

[Huntr Application Hub](https://help.huntr.co/en/articles/14367332-application-hub-and-packets)
describes generating packets for multiple saved jobs and comparing each
packet with a base resume. [Teal](https://www.tealhq.com/tool/resume-job-description-match)
recommends using posting terminology only for skills supported by experience.
[Huntr](https://help.huntr.co/en/articles/11031087-responsibility-qualifications-matching)
also describes qualification coverage and selecting existing achievements.

These descriptions overlap with resume tailoring and multi-job preparation.
Our defensible demonstration is the source-linked, hypothetical learning-budget
comparison across indexed postings, with explicit uncertainty and local cue
corrections. These public pages cannot prove competitors lack that combination.
No comparative user outcome or exclusive feature claim is established.
