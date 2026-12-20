# External skill holdout

On 20 December 2026, a bounded Greenhouse collection produced 13 remote-labelled
postings across GitLab, Canonical, Mozilla, Wikimedia and Elastic. Six boards
were attempted. Automattic returned HTTP 404. Elastic contributed one posting.
The collector took up to three per board in descending ID order, excluding
previously indexed or reviewed titles and near-duplicate text. Remote labels do
not establish country eligibility. The boards are not a representative market sample.

[Frozen cases](../evidence/benchmarks/skill-holdout-cases.json) contain 41 selected
cue labels, source links and short rationales. The assistant reviewed source
text before running the classifier. The matcher was frozen at the recorded
commit. No independent human reviewer adjudicated labels. Duties and alternatives
are labeled mentioned. Required includes explicitly requested capabilities.
These choices can be subjective.

[Results](../evidence/benchmarks/skill-holdout-results.json) show 32/41 exact
matches (78.0%). For required cues, 7 of 14 were recovered (50% recall), and
7 of 8 predicted required cues matched the labels (87.5% precision). Preferred
has only one example. The sample is too small for stable estimates. Selected
cue recall does not measure extraction recall over all skills in a posting.
Several missed requirements involve implicit project management or heading
context. A language alias was missed. The matcher can also promote a language
alternative to required. Check original postings before relying on a cue.

The study remains frozen. Any future changes should use separate development
examples and a new unseen holdout. This study cannot establish hiring outcomes.

## Reproduce

The source text is private and excluded from Git. With the original snapshot,
run `node scripts/evaluate-skill-holdout.mjs --snapshot <private-file>`. The
script checks the snapshot hash and refuses to evaluate a changed matcher.
To reproduce after matcher changes, check out the recorded baseline commit.
Use `--output <new-file>` to save a report without overwriting an existing file.
`node scripts/collect-skill-holdout.mjs .evidence-private/<new-file>` collects a
new sample for a separate study. New samples need new labels and hashes.
The public test checks the frozen report and labels without private source text.

The [Greenhouse Job Board API](https://docs.greenhouse.io/job-board.html)
documents public GET endpoints and possible rate limiting. This audit makes
one paced request per board and does not enable production redistribution.
