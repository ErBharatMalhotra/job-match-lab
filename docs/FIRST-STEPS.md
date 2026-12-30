# First-time experience

The start page previews the three steps. The daily plan links an original
practice task to a shortlisted listing's detected skill. Available templates
include a checklist. Other skills use general guidance. Users can write a
summary of completed work and explicitly confirm their review before adding
it to their resume as self-directed practice. This never adds a confirmed skill.
The listing context does not establish the employer's assessment requirements.

The daily work plan puts up to three recent, location supported listings first.
It explains detected skill matches and gaps, links to original sources, and
offers a practice task when a shortlisted required cue and time budget support
one. Users can review a role, inspect their resume and write a local practice
sample. Marking a review or practice done never confirms a skill or submits an
application. Applied, interviewed, offered and closed saved roles are omitted.
The time estimates are planning assumptions. The queue resets its review marks
on the next local day. Advanced tools remain available under the disclosure.

The Career Guide appears after a profile is available or the sample is opened.
Choose a field, priority and practice time to compare a suggested skill with an
alternative field. Suggestions use recent location supported indexed listings,
detected mentions and overlap with confirmed skills. A two hour practice block
is a planning estimate, not time to proficiency. The optional draft assumption
weights editorial examples of decision skills. It does not measure AI exposure.

Each field has a general example of AI assistance and a human decision. These
are editorial examples, including when a specific role has no task map. The
scenario checker looks for keywords and provides a sample answer. It cannot
judge reasoning or certify a skill. Drafts for real profiles stay in the local
workspace practice store. Sample drafts are temporary. The guide never changes
confirmed skills. Original job links appear under **Why this suggestion?**.

Run `npm run test:career-guide` against a production preview with `APP_URL` set
to its address. The browser check covers desktop, mobile, draft persistence and
unchanged profile skills.

The default page and `#start` explain the workspace in plain language. Add a
resume or select confirmed skills, review a first result, then browse jobs or
open the learning planner. The sample walkthrough uses the existing example
profile without saving it. Advanced tools remain available in navigation.

The first result counts recently observed, location-supported, grouped listings
with detected skill mentions. It suggests the single missing skill that would
complete the most sets of detected mentions, with alphabetical tie-breaking.
This is a hypothetical comparison and does not establish eligibility. The
expandable explanation links to original postings. The optional AI assumption
lets users explore assistance with one selected skill without changing their
confirmed profile or claiming the tool can perform that skill.
The optional career task comparison links to occupational examples and ranks
mapped skills against matching indexed listings. See the
[research and limitations](COMPETITOR-TASK-REVIEW.md).

The AI preparation section lets a reader select a skill mentioned in recent
location-supported ads, try a small exercise and check an AI-assisted draft.
Exercises are editorial examples and do not certify proficiency or predict
job security. Original ads can be inspected from the section. The exercise
does not change the confirmed profile.

## Reproduce the example

The [frozen case](../evidence/benchmarks/first-steps-case.json) records the index
revision, hash, example profile, counts and source links. Run
`node scripts/first-steps-case.mjs --check` with the referenced Git revision
available locally. The example is historical. The live index and local signal
reviews can produce different results.

## Three-minute walkthrough

1. Open [Start here](https://job-match-lab.pages.dev/#start) and choose **Try a sample**.
2. Open **Why this suggestion?** and inspect an original listing. Explain that
   counts reflect detected mentions, which may be incomplete.
3. Advance the guided example. Optionally open **What if AI helps with a task?**
   and choose a hypothetical assumption. It does not change the profile.
4. Open **Explore learning options** for the full budget planner, or browse
   jobs. The planner contains the detailed evidence and controls.
5. Add a local resume through the profile dialog and review it before saving.
   No signup is required.

For a task comparison, choose **Explore a career task with AI assumptions**,
select a role and change the assumed task. Inspect the source listings behind
each skill. Counts can be very small or zero.

The browser check `node scripts/first-steps-check.mjs` exercises the sample,
local import and navigation at mobile width. Automated checks cannot establish
whether a new user understands the page without assistance.

For the AI preparation walkthrough, choose a skill, open the linked job ads,
try the exercise with fictional data and explain how you checked the result.
Run `node scripts/ai-practice-check.mjs` against a production preview to
verify the desktop and mobile interaction.
