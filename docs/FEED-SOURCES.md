# Feed sources and coverage

Daily discovery of potential employer boards is described in
[Source discovery](SOURCE-DISCOVERY.md). Discovered boards require a separate
reuse review before they can enter the job index.

Wellfound and Y Combinator are available as external navigation links in the
explorer. Their jobs are excluded from the index and simulator. Wellfound's
[terms](https://wellfound.com/terms) restrict copying and redistribution.
Y Combinator's [terms](https://www.ycombinator.com/legal) restrict scraping and
data extraction without authorization. No authorized free jobs API was verified
during this review. The discovery workflow searches independent public GitHub
READMEs for employer board leads, including YC-related mentions.

The daily sync collects remote postings across disciplines. A provider may have
limited coverage in a particular field or country. A remote label does not
establish eligibility. The explorer exposes the original listing and source
attribution. Field labels are inferred from titles and available categories.

| Feed | Documentation | Collection and conditions |
| --- | --- | --- |
| Himalayas | [API](https://himalayas.app/docs/remote-jobs-api) | Search across fields, bounded results. Link to original listing. Respect the explicit `expiryDate` when provided and exclude expired listings. A missing feed item alone does not establish closure. |
| Jobicy | [RSS and API](https://jobicy.com/jobs-rss-feed) | Public feed, attribution and original links. Respect the provider's hourly refresh guidance. |
| Remotive | [API](https://github.com/remotive-com/remote-jobs-api) | Public API with delayed listings. Attribute Remotive and link to originals. Maximum four requests per day. |
| Remote OK | [FAQ](https://www.remoteok.com/faq) | Public API with attribution and original listing links. |
| Arbeitnow | [API](https://www.arbeitnow.com/blog/job-board-api), [terms](https://www.arbeitnow.com/terms) | Two pages per regional feed at most. Only explicitly remote records. Free noncommercial API use requires a link back. Commercial use requires contact. |
| Arbeitnow UK | [Regional API](https://www.arbeitnow.co.uk/api/job-board-api) | UK regional feed, same remote filter and attribution. Regional coverage can overlap. |
| We Work Remotely | [RSS](https://weworkremotely.com/remote-job-rss-feed) | Public RSS with attribution and original links. Expired items are excluded. |
| RemoteJobs.org | [API](https://remotejobs.org/developers/api) | Up to three 50-item pages. Display Powered by RemoteJobs.org and link to listings. Feed has a publication delay. |
| RemoShift | [API](https://remoshift.com/developers) | Up to four 25-item pages. Link to the detail URL and credit the source. |
| Remote First Jobs | [API](https://remotefirstjobs.com/jobs-api) | One page per daily run. Link and credit the source. Third-party redistribution is restricted. |
| Dev Global Jobs | [API](https://devglobaljobs.com/developers) | Up to 100 results, filtered for remote location signals. Display Powered by Dev Global Jobs and link to originals. Free use is limited to internal, research or noncommercial purposes. |
| RemoteCategory | [API](https://remotecategory.com/jobs-api/) | Up to two 50-item pages. Curated metadata under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source and license are displayed, with normalization and categorization noted. |

This project is a public, noncommercial demonstration. Recheck provider terms
and obtain any required permission before commercial use or redistribution.
The app links to providers and original postings. Some providers supply only
titles and metadata, so skill evidence may be incomplete.

The [coverage report](../evidence/benchmarks/feed-coverage.json) records fetched,
indexed and recently observed counts separately. Duplicates and older retained
records can make these numbers differ. Run `npm run audit:feeds` to check the
stored snapshot and `npm run report:coverage` to regenerate the report. Run
`npm run sync` to fetch live feeds when provider limits permit. The scheduled
workflow refreshes daily. A failed feed retains eligible previous observations
and is reported as failed. An absent posting is not proof of closure.

## Refresh recovery

The daily sync checks the Actions history before fetching. Attempts, including
failed fetches, have a 20-hour cooldown. A separate watchdog checks every six
hours and can dispatch the sync when a healthy index is at least 22 hours old
or the index has no successful sources. It avoids dispatching while a sync
is active. Manual watchdog runs default to a dry run. Rerunning a sync job
cannot bypass the cooldown.

The guard fails closed when the Actions API is unavailable. The watchdog
requires Actions write permission and the default branch. GitHub schedules
can be delayed or dropped, so recovery remains best effort. A healthy index
can still contain individual failed sources. Provider access restrictions
remain in effect. No extra external fetch is made by the watchdog itself.

## Refresh and deployment verification

Two successive failed observations for a source produce a GitHub Actions
warning with its last success and retained count. This uses stored statuses
and adds no provider requests.

After a refresh, the sync workflow checks that the generation time advanced,
source observations are consistent, retained postings keep their last-seen
time, IDs are unique and full descriptions are absent. It records counts in the
Actions job summary. A complete outage can still be published with retained
observations and is reported as a failed refresh.

After a successful push, the workflow polls the production site for the exact
committed index hash. It checks the deployed app's bundled index, with a bounded
retry window for Cloudflare builds. A mismatch fails the workflow so a stale
deployment is visible. The check does not trigger a deployment or guarantee
that a scheduled workflow will run. Run
`node scripts/verify-live-index.mjs --once` for a read-only check against the
local snapshot.

See [platform coverage and source protection](PLATFORM-COVERAGE.md) for provider access, optional USAJOBS setup and request safeguards.

## Field coverage and employer boards

The [field matrix](../evidence/benchmarks/field-coverage.json) breaks down
recent and retained postings by field and source. Run `npm run report:fields`
to regenerate it from the stored index. Counts use the snapshot time and
heuristic field labels. They do not estimate the whole market. Review `Other`
and low-coverage fields before prioritizing new sources.

The daily sync regenerates the matrix alongside the index. Company boards
remain disabled until their intended reuse has been checked. To enable a board,
record `reuseReview.evidenceUrl`, `reuseReview.checkedOn` (YYYY-MM-DD), and
`reuseReview.scope` in `config/company-boards.json`, then set `enabled` to true.
The sync validates the presence of this review. A reviewer must still establish
that the source terms or permission cover the actual use. A public endpoint
alone does not grant redistribution rights.

Arbeitnow UK and RemoShift returned HTTP 403 in the 21 December snapshot.
Keep their retained records labeled unavailable and respect existing cooldowns.
Review provider access guidance before retrying or changing integration routes.

## Targeted recovery

The 22 December GitHub sync received 403 from Arbeitnow UK and RemoShift
and HTML from RemoteCategory. Their documented public endpoints returned
JSON during the 23 December local recovery. The repair observed 2, 100 and
100 remote postings respectively. Provider availability can vary by network.

`node scripts/repair-failed-feeds.mjs` checks these failed sources after
their recorded retry time. Add `--write` to save the result. Requests use the
scheduled sync's budgets and backoff. Review the index and regenerate coverage
reports before publishing. Partial repair leaves the full-sync clock unchanged
so scheduled recovery still runs on time.

The scheduled source-recovery workflow checks the same eligible providers every
six hours. It respects persisted source and host cooldowns and shares the
index-sync concurrency group. Manual dispatch defaults to a dry run. A
published recovery verifies the index and production hash. A retry can still
fail, and a partial recovery never advances the full-sync clock.

## Source health diagnostics

The source-health panel separates records absent from the latest rolling feed,
failed source checks, old observations and unknown timestamps. A retry time
is the earliest eligible time, with actual execution dependent on scheduling.
The read-only command `npm run audit:feeds -- --sources` prints the same
per-source counts and sanitized failure reasons. A missing feed item does not
establish that the position closed.
