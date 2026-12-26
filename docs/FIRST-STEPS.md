# First-time experience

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
