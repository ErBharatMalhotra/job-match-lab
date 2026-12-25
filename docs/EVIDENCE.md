# Codex evidence collection

For a private metadata inventory alongside the reviewed appendix, export a
fresh candidate with `python scripts/export-project-transcript.py --private-terms
.evidence-private/terms.json`. Copy the candidate to
`.evidence-private/project-context-transcript-fresh.json` after preserving the
source used by the reviewed appendix. Then run
`node scripts/render-submission-draft.mjs --reviewed-project-transcript --candidate-inventory --private-terms .evidence-private/terms.json`.
The inventory includes completed directory-matched turns and observed metadata
only. It does not establish project relevance or approve message contents.
Review the private PDF before sharing. Inventory and milestone totals overlap.

For each meaningful session, record the stage, task, actual prompt and response
where available, start/end timestamps, model and effort if observed, available
token usage, tools used, decisions, tests and commit references.

Keep raw transcripts in .evidence-private/ or outside the repository.
Review and redact before publishing any excerpts. Record unavailable fields as
null. The final pack must distinguish observed telemetry from manual summaries.

The submission form lists Understand, Plan, Build, Test, Review, Document, Ship
and Automate. Use these names in the evidence records.
Keep evidence as work happens. npm run evidence rebuilds the index from
reviewed session records in evidence/sessions/.

## Optional CLI capture

From PowerShell, with an authenticated Codex CLI

~~~powershell
./scripts/run-codex.ps1 -Stage "Test" -Prompt "Review the simulator tests and fix any failures." -Effort medium -Reason "Known fixtures and bounded scope" -Acceptance "Simulator tests pass and changed cases are explained"
~~~

This runs a new Codex task and consumes your available allowance. It records
the emitted JSONL, prompt, wall-clock timestamps and requested settings privately.
The generated draft includes recorded usage and completed event types when
available. Requested settings do not prove the model actually used.

Review the draft and raw log, remove secrets and personal data, remove the
raw prompt and replace raw responses with a task summary. Copy the reviewed
record to `evidence/sessions/`, set `reviewedForPublic` to true, and run
`npm run evidence`. Keep private logs out of Git. CLI capture covers only that
invocation. For desktop chats, record available metadata and redacted excerpts
manually. Do not infer hidden reasoning or unavailable token counts.

## Private PDF draft

After reviewing the manifest and running `npm run evidence`, install ReportLab
in a local Python environment and run `python scripts/render-evidence.py`.
The PDF draft is written to the ignored `.evidence-private/` directory.
Review it against the submission form before exporting the final pack.

## Desktop session telemetry

See [effort policy](EFFORT.md). Run `python scripts/reconcile-turns.py <private-log>`
to count unambiguous completed turns. Add `--apply` to refresh matched records
and inspect the diff before rebuilding. Each total belongs to one milestone.
The original milestone start remains available alongside the turn start.
Cached inputs are already included in inputs. Reasoning tokens are part of
outputs. Never add either subset to total usage.

For project-context exports, first review the private transcript against each
milestone's task context. Then preview explicitly selected records with
`python scripts/reconcile_project_milestones.py --ids ID [ID ...]`.
Add `--apply` only after reviewing the matches. The tool requires one
completed turn with consistent model and usage metadata, and counts shared
turn usage once. Timestamp overlap alone does not establish task ownership.
The private export must remain outside Git.

To verify selected reconciled milestones against a private desktop log, use
`python scripts/check-turn-telemetry.py --log <private-log> --assign ID=TURN_START`
for each record in the same invocation. The first sorted ID owns shared usage.
Use `--write` only after matching the milestones to the completed turn.
The separate adoption reviews can be checked with
`python scripts/reconcile-adoption-reviews.py --check`.

Local Codex session JSONL can contain turn settings, completion timestamps and
usage records. Reviewed milestone records may include these observed values.
Usage is per whole turn and can cover several milestones. Count a shared turn
once when calculating totals. Keep raw session files private and review any
excerpts for personal data before publishing.

## Private transcript appendix

For an optional submission draft, identify the local Codex JSONL session
containing the recorded project turns and run

~~~powershell
python scripts/export-private-transcript.py <local-session.jsonl>
python scripts/render-evidence.py --include-private-transcript
~~~

The exporter selects turns matching recorded start timestamps. It includes
visible user and assistant text and excludes tool outputs, images and internal
reasoning. Basic redaction can miss sensitive information. Review the private
JSON and PDF before uploading. The default PDF omits the appendix. Keep both
drafts in the ignored private folder.

For a Unicode preserving PDF with the available visible conversation, run
`node scripts/render-submission-draft.mjs --include-private-transcript` after
exporting the transcript. Omit the flag for the summary only version. The
draft is written to `.evidence-private/`. Review it for personal information,
missing turns and the 10 MB upload limit before submitting.

To search all local session logs for timestamp-matched project turns, run

~~~powershell
python scripts/audit-evidence-telemetry.py
python scripts/export-private-transcript-expanded.py "$HOME/.codex/sessions"
node scripts/render-submission-draft.mjs --expanded-transcript
~~~

The expanded draft is separate from the earlier draft. It can still omit
unmatched turns and requires a privacy review before upload.

## Project-directory transcript candidate

To recover additional visible turns with the project working directory, run

~~~powershell
python scripts/export-project-transcript.py --include-active
node scripts/render-submission-draft.mjs --project-context-transcript
~~~

The candidate is written only to `.evidence-private/`. Directory matches can
include unrelated conversations. Review every message for relevance, names,
credentials and other personal details before sharing. Redaction is incomplete.
Active turns lack completed usage. Tool outputs, images and internal reasoning
are excluded. Internal goal context is also excluded. First-pass redaction
covers common credential formats, authorization codes and private keys.
The project appendix records observed tool-call names and counts per turn,
without arguments or results. Calls do not prove successful execution.
Usage is omitted when the recorded model cannot be matched unambiguously.
Run `python -m unittest discover -s tests -p "test_evidence_redaction.py"`
to check these cases. The generated PDF must be reviewed for the 10 MB limit. This
candidate is not automatically a submission-ready file.

The project-context PDF also summarizes completed transcript usage by observed
context setting. Invalid counters are excluded and reported. These private
transcript totals overlap with milestone records, so do not add them together.
Turn identities are used to detect duplicates. Review relevance and privacy
before uploading any appendix.

Separately reconciled CLI review reports can be attached to a reviewed
milestone using `cliReviewReport` with a path under `evidence/benchmarks/`.
The PDF includes each observed model, effort, completed-turn interval and
token counters. For the authentication review, run
`python scripts/reconcile-auth-reviews.py --check` on the machine holding
the private CLI events and local session logs. The public report contains no
thread identifiers or raw transcripts.

## Private submission preflight

Install `pypdf` in the local Python environment for the PDF check. Keep a JSON
array of private names or identifiers in `.evidence-private/terms.json`.
The optional terms are redacted from the project transcript candidate and can
also be checked in the resulting PDF.

~~~powershell
python scripts/export-project-transcript.py --private-terms .evidence-private/terms.json
node scripts/render-submission-draft.mjs --project-context-transcript --private-terms .evidence-private/terms.json
python scripts/check-submission-pdf.py .evidence-private/Codex-Evidence-Pack-project-context-review.pdf --private-terms .evidence-private/terms.json --report .evidence-private/pdf-preflight.json
~~~

The check reports page numbers and categories without printing matched text.
It checks a conservative 10,000,000-byte limit and common sensitive patterns.
PDF extraction can miss text, and pattern matching cannot establish relevance,
consent or complete privacy. Review the rendered PDF before upload. The
appendix contains available visible messages only, and excludes tool output,
images and internal reasoning. Keep all candidates and reports private.

## Reviewed project appendix

Directory matching can include unrelated discussions. After exporting a private
candidate, create a private review checklist.

~~~powershell
python scripts/review-project-transcript.py template
~~~

Inspect each turn in the candidate and enter an include or exclude decision
and a reason in the private checklist. Include only relevant, privacy-reviewed
turns. The source hash invalidates decisions after any new export. Apply the
review and render the selected appendix with

~~~powershell
python scripts/review-project-transcript.py apply
node scripts/render-submission-draft.mjs --reviewed-project-transcript --private-terms .evidence-private/terms.json
python scripts/check-submission-pdf.py .evidence-private/Codex-Evidence-Pack-reviewed-project-review.pdf --private-terms .evidence-private/terms.json
~~~

The checklist records decisions, not independent proof of privacy. Inspect the
rendered file before uploading. Keep all review files and PDFs private.

The PDF opens with a five-criterion judging guide linking to reviewed milestone
records. The renderer rejects missing references. The PDF preflight checks for
the guide and broken named internal links. The reviewed appendix may contain a
selected subset of visible turns. State its scope and cutoff when sharing it.
The full private candidate remains separate and is not automatically approved.
