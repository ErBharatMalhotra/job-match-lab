# Originality and usefulness review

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
