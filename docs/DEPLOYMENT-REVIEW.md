# Deployment and feed log review

On 20 December 2026, [quality run](https://github.com/ErBharatMalhotra/job-match-lab/actions/runs/50633698985)
completed successfully. The production UX check and local live browser smoke
passed. The smoke opened the budget comparison with HTTP 200 and no observed
page errors, console errors or same-origin failed requests.

The [refresh log](https://github.com/ErBharatMalhotra/job-match-lab/actions/runs/50632377009)
reported HTTP 403 from Arbeitnow UK and RemoShift. Ten other sources succeeded.
The stored index contained 965 recent postings, 101 retained from unavailable
sources and 448 absent from the latest rolling feeds. These states do not prove
closure. The overall workflow succeeded with source warnings.

Cloudflare's production deployment list showed commit `3ccf17e` for the latest
production deployments. The production alias and a deployment URL served
working builds. The connected Git build and the direct upload had different asset
hashes, so the alias was checked separately. This static app has no Pages
Functions runtime logs to tail. Browser checks cannot establish all-user health.

Run `node scripts/live-smoke.mjs` to check the production alias. Set `APP_URL`
to inspect a specific deployment. Source refreshes are rate limited by providers.

## Updated release

[Refresh run 50637325016](https://github.com/ErBharatMalhotra/job-match-lab/actions/runs/50637325016) succeeded at index commit `0a72ffe`. The audit found 9 available sources, 862 recent postings and 201 retained from unavailable sources. Arbeitnow UK and RemoShift returned HTTP 403. RemoteCategory returned HTML where JSON was expected. The workflow succeeded with these warnings.

[Production deployment](https://ecb218b5.job-match-lab.pages.dev/) and the [production alias](https://job-match-lab.pages.dev/) served the same bundle. Both smoke checks returned HTTP 200, opened the budget panel and reported no page, console or same-origin request errors. The production UX suite also passed before the release. No live Functions logs exist for this static app.
