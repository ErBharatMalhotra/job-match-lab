# Qualification detection review

The matcher recognizes more candidate qualification headings and direct skill
phrases, handles Go in language lists, and scopes alternatives to the named
skills. Enthusiasm and examples remain conservative signals. The application
still asks users to inspect the original posting.

## Evidence and limits

| Selected cue study | Baseline | Current | Required recall |
| --- | --- | --- | --- |
| [Prior holdout](../evidence/benchmarks/skill-holdout-postguard.json) | 32/41 | 37/41 | 7/14 to 12/14 |
| [Confirmation](../evidence/benchmarks/skill-confirmation-postguard.json) | 30/34 | 30/34 | 2/2 to 2/2 |
| [Final sample](../evidence/benchmarks/skill-final-postguard.json) | 29/36 | 29/36 | 5/8 to 5/8 |

The first candidate reduced confirmation agreement to 29/34. A narrower guard
restored it to 30/34. The [initial confirmation](../evidence/benchmarks/skill-confirmation-results.json)
and [pre-guard final](../evidence/benchmarks/skill-final-results.json) preserve
those evaluations. The final guard was added after reviewing results. All
post-guard scores are regression checks. They do not establish a fresh holdout
gain. Required precision on the final sample stayed 5/8. The samples use
assistant labels, selected cues and small remote-labelled Greenhouse postings.
No independent human review or full extraction recall is available. Repeated
employer templates and subjective labels can affect results.

## Reproduction

Private snapshots are excluded from Git. With the original snapshot, run
`node scripts/compare-skill-confirmation.mjs --study final --candidate <commit> --snapshot <private-file>`.
Use `--study holdout` or `--study confirmation` for the other sets. The script
checks the snapshot hash and loads baseline and candidate code from Git.
Use `--output <new-file>` to save a report. The public tests validate report
integrity without private descriptions. Collection scripts record bounded
public requests and exclude reviewed titles. See the frozen cases for sources
and selection limitations.

## Follow-up qualification review

The matcher recognizes explicit coding proficiency lists joined by “and”.
A standalone skill in a minimum section can take precedence over a preferred
section for the same skill. Explicit conflicting statements and alternatives
remain uncertain.

The [follow-up comparison](../evidence/benchmarks/qualification-followup.json)
improved selected required cues from 6/9 to 9/9 on the development examples.
The fresh selected follow-up remained 3/3 required and 0/1 falsely required.
Earlier regression sets remained 37/41, 30/34 and 29/36.
These are small assistant-labeled samples, with no independent human review.
The development examples informed the fix. The follow-up does not establish
market-wide accuracy. Stored postings receive new cues at the next successful
feed refresh.

Reproduce the comparison with the private snapshots using
`node scripts/compare-qualification-followup.mjs`. Public reports omit full
posting descriptions.
