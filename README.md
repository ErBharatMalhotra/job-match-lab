# Job Match Lab

A standalone, free-to-use remote job workspace with an explainable skill
simulator, local resume editor and application tracker.

[Open Job Match Lab](https://job-match-lab.pages.dev/) · [Quality checks](https://github.com/ErBharatMalhotra/job-match-lab/actions/workflows/ci.yml)

## Run locally

Requirements are Node.js 24 and npm.

~~~powershell
npm ci
npm run dev
~~~

Open the URL printed by Vite. The repository includes a dated metadata index so the
app works without API keys or a network connection after installation.

~~~powershell
npm test
npm run build
npm run preview
~~~

## Refresh jobs

~~~powershell
npm run sync
~~~

The sync currently reads Himalayas, Jobicy, Remotive and Remote OK. It filters
technology titles, normalizes fields, deduplicates and preserves source links.
Himalayas also searches India-focused technology roles. Results are a limited
sample of the available feeds, not a complete global job inventory.

The GitHub Actions workflow runs daily at 02:17 UTC and can be started manually.
Standard hosted runners in public repositories are free subject to GitHub's
policies. Larger runners and storage can incur charges. Enable Actions and
repository write permission for the sync workflow when deploying. Scheduled
runs can be delayed or disabled for inactive repositories.

Company-board adapters for Greenhouse, Lever, Ashby and SmartRecruiters are
configured in `config/company-boards.json`. They are disabled by default.
Verify the employer's reuse terms before enabling a board. Board identifiers
are specific to each employer. The SmartRecruiters adapter currently reads
the first page only.

## Source rules

- [Himalayas](https://himalayas.app/docs/remote-jobs-api) requires visible attribution.
- [Jobicy](https://jobicy.com/jobs-rss-feed) requires attribution, source links,
  paced requests and compliance with its fair-use policy. Its public feed
  covers a rolling seven-day window.
- [Remotive](https://github.com/remotive-com/remote-jobs-api) requires attribution
  and linking to Remotive. Do not gate listings behind signup or redistribute
  them to third-party job aggregators. Keep requests to at most four per day.
- [Remote OK](https://remoteok.com/faq) requires credit and a link to its listing.
- Public ATS endpoints do not automatically grant redistribution rights.

The public index stores listing metadata, detected skills and a description fingerprint. Full descriptions are linked at the source and are not published in the index.

Each source can change its terms or limits. Review them before a public or
commercial launch. The explorer and simulator default to postings observed
within 48 hours in the latest successful feed. The explorer can show older or
unverified records with their status. An omitted posting is retained for up to
7 days after its last observation, and a failed source for up to 14 days.
These are retention windows. A missing feed record does not prove closure.
Source health shows the last check and last successful check. A complete
outage records the failure and makes the scheduled workflow fail after the
index update.

## Product behavior

The starting profile is an editable sample. Select your profile at the bottom
of the sidebar to replace its country and skills. The simulator compares
detected required skill cues by default. Switch to all mentions to include
preferred and unclear skills. Required-cue mode excludes postings without
a detected required cue. Both modes exclude unclear or restricted locations.
Cues can be incomplete, and the result is not a hiring probability.

The learning-budget planner evaluates combinations of up to eight frequently
missing skills in the selected coverage basis using editable hour estimates. It maximizes newly
covered postings in the indexed sample, with lower estimated cost breaking ties.
The estimates are user inputs and do not predict learning outcomes.

Run the reproducible synthetic benchmark with `npm run benchmark`. Its report
is written to `evidence/benchmarks/synthetic.json`. The cases are regression
checks and do not establish accuracy on the wider job market.

Resume Studio imports selectable PDF, DOCX or TXT text locally. Review the
import, enter one confirmed experience bullet per line, and update evidence.
The preview ranks bullets by detected skill overlap and lets you select, edit
and save a version for each job. Wording suggestions preserve the supplied
facts and require review.
Print to PDF using the browser. Scanned PDFs require pasted text.

Profiles and saved applications live in browser local storage. Clearing browser
data removes them. No account or paid AI service is required. Do not enter
secrets or sensitive information into public issues or evidence files.

## Verify the browser flow

With the dev server running and Chrome or Edge installed

~~~powershell
node scripts/smoke.mjs
~~~

Set `APP_URL` and `CHROME_PATH` if needed. Playwright can also use its own
installed Chromium. Screenshots are saved under the ignored
`.evidence-private/` directory.

## Challenge evidence

Read [AGENTS.md](AGENTS.md), [the product specification](docs/PRODUCT.md) and
[the evidence guide](docs/EVIDENCE.md) and [the judging audit](docs/JUDGING.md). Add reviewed records in
`evidence/sessions/`, then run

~~~powershell
npm run evidence
~~~

The pack includes a Markdown report and JSON manifest. Raw transcripts stay
outside Git. Unknown model, effort, timing and token fields remain unavailable.
For CLI sessions, `codex exec --json` can capture emitted events and usage.
Desktop conversations may require manual review and export.

## Deployment

Connect the public repository to Cloudflare Pages using the GitHub integration.
Choose the `main` production branch, build command `npm run build`, output
directory `dist`, and Node.js 24 (the repository includes `.nvmrc`).
Cloudflare then rebuilds on pushes to the connected branch. Restrict the
Cloudflare GitHub App to this repository when authorizing access.

The app is also runnable locally from the public source repository. The job
index is refreshed by the separate GitHub Actions sync workflow.

## Feed health and Codex workflow

Run `npm run audit:feeds` to inspect the stored index. It reports recent,
stale, missing and unavailable observations and exits with an error when no
source succeeded or no recent postings remain. The scheduled sync runs this
audit before committing the refreshed index and reports failures in Actions.

The project skill at `.agents/skills/job-feed-audit/SKILL.md` guides Codex
through feed health reviews. The audit is read-only and never fetches data.
