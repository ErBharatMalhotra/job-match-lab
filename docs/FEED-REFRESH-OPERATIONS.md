# Scheduled feed refresh

The primary workflow is scheduled daily at 02:17 UTC. GitHub may delay
scheduled runs. A 20-hour minimum interval prevents repeated full-feed requests,
including failed attempts and reruns. The hourly overdue watchdog checks
GitHub workflow metadata and the stored full-sync timestamp. It dispatches a
refresh only when the cooldown is clear and the full index is at least
22 hours old, or has no successful source. Partial repairs do not reset
the full-sync clock. The watchdog itself does not fetch job feeds.

Eligible failed sources have a separate six-hour recovery schedule and
per-source backoff. Source access restrictions can still prevent recovery.
GitHub Actions availability, permissions and scheduling affect timing.

Open the index status button in the website header to inspect Source health.
Each row shows the last check, last successful check, age classification,
recent and retained counts, and retry eligibility when available. A successful
check does not mean every job was newly posted. Current means within 28 hours,
due means over 28 through 48 hours, stale means over 48 hours, and unknown
means the timestamp is missing or invalid. A failed check never proves closure.
