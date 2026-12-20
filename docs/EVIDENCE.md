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
