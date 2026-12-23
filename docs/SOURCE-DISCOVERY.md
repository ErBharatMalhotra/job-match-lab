# Daily employer board discovery

The Discover employer boards GitHub Action runs daily at 03:47 UTC and can
also be started manually. GitHub may delay or skip scheduled runs. Scheduled
workflows can be disabled after 60 days of inactivity in public repositories.

## What it does

The action searches public GitHub repository READMEs for Greenhouse, Lever,
Ashby and SmartRecruiters board links. It checks the newest search results and
rotates through older result pages. Additional GitHub searches look for
READMEs mentioning Y Combinator alongside each board host. A mention does not
establish YC affiliation. Searches and README reads are bounded.
Only HTTPS links on the supported hostnames with valid board identifiers are
accepted. The action never executes repository code.

Results go to [the review queue](../config/discovered-boards.json), with
repository provenance and first and last seen times. Registered boards are
excluded. Each run checks up to three pending endpoints per provider, pacing
requests and revisiting checks after seven days. A reachable endpoint only
confirms the response shape at the time of the check. It does not establish
reuse permission, job freshness, remote eligibility or a valid open position.
Failures remain unconfirmed and do not close jobs.

## Review and enable

1. Inspect the original board and the linked source repository. Confirm the
   employer and that the board belongs to it.
2. Review the provider and employer terms for the intended public display and
   attribution. Obtain permission if required. A public API alone is not
   permission to redistribute its content.
3. After approval, add the board to `config/company-boards.json` with
   `enabled: true` and a `reuseReview` containing `evidenceUrl`, `checkedOn`
   and `scope`. Include the company name and any required attribution.
4. Run tests and the normal feed sync when permitted. The next discovery run
   removes registered boards from the queue. The existing feed policy still
   applies to job collection and location classification.

## Run locally

```powershell
node scripts/discover-boards.mjs
node scripts/check-board-leads.mjs
```

These commands print summaries without saving. Add `--write` to persist
changes. Set `GITHUB_TOKEN` to an authorized GitHub token for higher API limits.
The token is sent only to the GitHub API and must never be committed. Endpoint
checks use public provider endpoints without credentials.

To start the scheduled workflow manually on the default branch

```powershell
gh workflow run discover-sources.yml --ref main
```

The workflow commits the queue with the Actions token. Repository settings
must allow Actions to write contents. Discovery is a lead generator, so it
can miss sources that are not linked in the searched READMEs.
