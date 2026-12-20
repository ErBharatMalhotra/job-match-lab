# Codex evidence collection

For each meaningful session, record the stage, task, actual prompt and response
where available, start/end timestamps, model and effort if observed, available
token usage, tools used, decisions, tests and commit references.

Keep raw transcripts in .evidence-private/ or outside the repository.
Review and redact before publishing any excerpts. Record unavailable fields as
null. The final pack must distinguish observed telemetry from manual summaries.

Use the workshop's official eight stage names when available. Proposed working
stages are Understand, Design, Build, Test, Review, Deploy, Operate and Automate.
Keep evidence as work happens. npm run evidence rebuilds the index from
reviewed session records in evidence/sessions/.

## Optional CLI capture

From PowerShell, with an authenticated Codex CLI

~~~powershell
./scripts/run-codex.ps1 -Stage "Test" -Prompt "Review the simulator tests and fix any failures." -Effort medium
~~~

This runs a new Codex task and consumes your available allowance. It records
the emitted JSONL, prompt, wall-clock timestamps and requested settings privately.
The generated draft includes recorded usage and completed event types when
available. Requested settings do not prove the model actually used.

Review the draft and raw log, remove secrets and personal data, then copy the
reviewed draft to `evidence/sessions/`, set `reviewedForPublic` to true, and run
`npm run evidence`. Keep private logs out of Git. CLI capture covers only that
invocation. For desktop chats, record available metadata and redacted excerpts
manually. Do not infer hidden reasoning or unavailable token counts.
