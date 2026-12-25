# Application queue review

Two read-only Codex CLI runs used the same prompt and revision `c74b25f`.
The requested model was gpt-6-luna, at low and high effort respectively.
The [usage audit](../evidence/benchmarks/queue-review-effort.json) matches
completed CLI usage to local turn metadata. Recheck locally with
`python scripts/reconcile-queue-review.py --check`. Private logs are required.

Low flagged the extra activation for preparation and ambiguous action names.
High also flagged silent snapshot replacement, comparison of raw and locally
corrected cues, and drafts lost when filtering. These were checked against the
handlers and covered by regression tests. Preparation now opens the kit directly,
and action names include the company. Filtering keeps activity forms mounted.
Storage warnings also appear beside activity and receipt confirmations when
the saved-applications key cannot be persisted.

Provider comparisons use the original source cues from the saved snapshot.
Explicit adoption applies any current local review to the new snapshot. Opening
a kit preserves the saved snapshot until the user explicitly reviews a change.

Each setting ran once. Tool choices and token usage vary. These results cannot
establish that effort alone caused the difference or predict future reviews.
