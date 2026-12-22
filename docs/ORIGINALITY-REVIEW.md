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
