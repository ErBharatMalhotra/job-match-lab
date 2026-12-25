# Question bank and ATS checker

## Practice library

Open Assessment practice, then Explore question bank. The library contains
1,450 original practice variants across aptitude (300), logical reasoning
(300), English (250), work scenarios (250), work preferences (100), company
cases (150), and runnable coding and SQL (100).

Many variants share a template or technique, with different parameters or
contexts. They represent 1,450 exercises, not 1,450 independent assessment
designs. Company cases use the role context from the company paths. These
exercises have no employer affiliation and do not reproduce actual tests.

Browse by category and difficulty, search, practice individually or start a
randomized mock. Timed mocks allow one minute per exercise. The clock continues
while away. Choice answers are scored after finishing. Written work and
preferences are for self-review. Up to ten bank sessions are saved in the
local practice workspace. Runnable tasks open in the isolated JavaScript or
SQLite lab, with synthetic test fixtures.

## ATS checker

Open ATS checker or send a tailored draft from Resume studio. Import a PDF,
DOCX or TXT file locally, paste a resume, and select an indexed job or paste
its description. Analyze to capture a baseline. Editing the text recalculates
coverage. Missing skills can be added only after confirmation. Wording edits
are individually applied and preserve the supplied facts. Download the
reviewed text if needed. The checker keeps its draft in page memory.

The estimate weights recognized required cues at 3, preferred cues at 2 and
other mentions at 1. Optional cues are excluded. A missing denominator
produces no score. Text matches can be misleading and the supported skill
vocabulary is finite. The format checks look for text, common headings and
an email. This estimate cannot reproduce a particular employer's screening
rules or verify experience.

For context on parsing limitations, see [Lever's parsing guide](https://help.lever.co/s/article/Understanding-Resume-Parsing)
and [Greenhouse's parsing guidance](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse).
The implementation uses independent rules.

## Practice to job impact

For selected missed assessment topics, the results suggest a related hands-on
exercise. The mapping is limited to explicitly related concepts. Unanswered
questions can also appear as review suggestions.

After passing all local checks in the JavaScript or SQL lab, use **Simulate in
jobs** to open a hypothetical skill scenario. The simulator shows newly covered
postings for the profile's country and selected cue basis. Open **Review in ATS**
on a posting to carry its target into the local resume checker. Load a profile
draft or import a resume to analyze it.

The browser retains up to 20 distinct passing task summaries without code.
The practice catalog can reopen a scenario from this history. Passing visible
checks does not certify proficiency, employment experience or hiring readiness.
The flow never adds a skill to the confirmed profile or resume automatically.

## Resume claim context

The local ATS estimate excludes common explicit English denials and learning
goals from matched skills. A separate positive mention can still count. The
checker labels excluded mentions for review. These heuristics cannot establish
experience and may miss other phrasing or languages.

## Review of claim context

Two read-only Codex reviews used the same revision and prompt at low and high
effort. The [observed settings and usage](../evidence/benchmarks/ats-context-review.json)
were reconciled with completed local turns. Both identified denial-scope and
canonical-name issues. The lower-effort run also flagged independent clauses
and the high-effort run identified reverse denial notation. Findings were
checked with regression cases before fixing them.

The [frozen comparison](../evidence/benchmarks/ats-context-regression.json)
passes 3 of 14 curated cases on the previous revision and 14 of 14 after the
fix. Run `node scripts/evaluate-ats-context.mjs --check` with the baseline commit
available locally. These cases were selected from the reviews and do not
estimate general accuracy. One run per effort cannot establish superiority.
