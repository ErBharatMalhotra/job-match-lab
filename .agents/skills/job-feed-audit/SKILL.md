---
name: job-feed-audit
description: Audit Job Match Lab feed freshness and source health after a sync or when investigating missing job listings. Use for feed snapshot review and outage diagnosis.
---

# Job feed audit

Read AGENTS.md and the feed freshness section of docs/PRODUCT.md. Run
`npm run audit:feeds` to inspect the stored index. The command is read-only.

- Distinguish a failed source, a posting absent from a rolling feed, and an old observation. None proves a job has closed.
- Check source last-success timestamps and the count of recent postings before diagnosing an outage.
- For a regression, add a focused case in tests/freshness.test.js or tests/feed-audit.test.js and run npm test.
- Preserve source attribution in listings and omit full descriptions from public audit reports. Do not refresh external feeds unless the task calls for it.
