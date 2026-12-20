# Job Match Lab — Codex Evidence Pack

Generated from reviewed session records. Missing telemetry is marked unavailable.

## Lifecycle coverage

- **Understand** 001-initial-build, 011-form-alignment-review
- **Plan** 001-initial-build, 011-form-alignment-review
- **Build** 001-initial-build, 002-resume-and-capture, 003-optimizer-validation, 005-skill-requirement-signals, 008-ux-accessibility-recovery, 009-requirement-aware-simulator, 010-feed-reliability
- **Test** 001-initial-build, 002-resume-and-capture, 003-optimizer-validation, 004-location-review, 005-skill-requirement-signals, 006-cloudflare-git-deploy, 007-skill-cue-review, 008-ux-accessibility-recovery, 009-requirement-aware-simulator, 010-feed-reliability
- **Review** 002-resume-and-capture, 003-optimizer-validation, 004-location-review, 005-skill-requirement-signals, 007-skill-cue-review, 008-ux-accessibility-recovery, 009-requirement-aware-simulator, 010-feed-reliability, 011-form-alignment-review
- **Document** 011-form-alignment-review
- **Ship** 005-skill-requirement-signals, 006-cloudflare-git-deploy
- **Automate** 001-initial-build, 002-resume-and-capture, 006-cloudflare-git-deploy, 007-skill-cue-review, 008-ux-accessibility-recovery, 010-feed-reliability

## 001-initial-build · Understand / Plan / Build / Test / Automate

**Task** Initialize the standalone Job Match Lab project and build the first working flow.

**Recorded start** Unavailable
**Recorded end** Unavailable
**Model** Unavailable
**Reasoning effort** Unavailable
**Requested model** Unspecified
**Configured effort** Unspecified
**Token usage** Unavailable
**Capabilities** Workspace inspection, File editing, Shell commands, Web documentation research, Browser smoke testing
**Chat text** Omitted from public evidence.
**Response / outcome** Inspected the empty workspace, initialized Git and React/Vite, implemented job feeds, browser-local profile and resume tools, skill simulation, tracking, tests and scheduled synchronization. Ran a browser smoke test and production build.
**Evidence type** Manual session summary from the current conversation
**Artifacts** Initial baseline commit, AGENTS.md, docs/PRODUCT.md, src/lib/, src/App.jsx, scripts/sync.mjs, tests/matching.test.js, .github/workflows/

## 002-resume-and-capture · Build / Test / Review / Automate

**Task** Preserve Git history and evidence while improving resume tailoring.

**Recorded start** Unavailable
**Recorded end** Unavailable
**Model** Unavailable
**Reasoning effort** Unavailable
**Requested model** Unspecified
**Configured effort** Unspecified
**Token usage** Unavailable
**Capabilities** File editing, Shell commands, Automated testing, Browser smoke testing
**Chat text** Omitted from public evidence.
**Response / outcome** Added local per-job resume versions and reviewable wording suggestions, company-board remote filtering, a private CLI evidence capture script, and tests. Verified 24 unit tests, production build, PowerShell syntax and the browser smoke flow including PDF import and version saving.
**Evidence type** Manual session summary from the current conversation
**Artifacts** src/lib/resume.js, scripts/run-codex.ps1, scripts/import-evidence.mjs, tests/resume.test.js, scripts/smoke.mjs

## 003-optimizer-validation · Build / Test / Review

**Task** Improve the skill-gap simulator with a learning-hour budget and validate the result.

**Recorded start** Unavailable
**Recorded end** Unavailable
**Model** Unavailable
**Reasoning effort** Unavailable
**Requested model** Unspecified
**Configured effort** Unspecified
**Token usage** Unavailable
**Capabilities** File editing, Shell commands, Unit testing, Synthetic benchmarking, Browser smoke testing
**Chat text** Omitted from public evidence.
**Response / outcome** Added a bounded skill-plan optimizer with editable learning costs. Production build passed, 27 unit tests passed, 21 synthetic benchmark checks passed, and browser smoke flows passed. Synthetic checks do not establish real-world accuracy.
**Evidence type** Manual milestone summary from the same conversation
**Artifacts** scripts/benchmark.mjs, evidence/benchmarks/synthetic.json, scripts/smoke.mjs

## 004-location-review · Test / Review

**Task** Review location labels from a small stored posting sample and fix country-only variants.

**Recorded start** Unavailable
**Recorded end** Unavailable
**Model** Unavailable
**Reasoning effort** Unavailable
**Requested model** Unspecified
**Configured effort** Unspecified
**Token usage** Unavailable
**Capabilities** Workspace inspection, File editing, Shell commands, Unit testing, Regression evaluation
**Chat text** Omitted from public evidence.
**Response / outcome** Twelve hand-labeled cases from stored posting location strings exposed two failures for US Only and UK Only. Updated country alias handling and added regression cases. All 12 cases, 33 unit tests and the production build passed. The sample is small and not independently reviewed.
**Evidence type** Manual milestone summary with repeatable location cases
**Artifacts** src/lib/matching.js, tests/matching.test.js, evidence/benchmarks/location-review-cases.json, evidence/benchmarks/location-review.json, scripts/review-locations.mjs

## 005-skill-requirement-signals · Build / Test / Review / Ship

**Task** Add conservative requirement cues to the job explorer and publish the reviewed project.

**Recorded start** Unavailable
**Recorded end** Unavailable
**Model** Unavailable
**Reasoning effort** Unavailable
**Requested model** Unspecified
**Configured effort** Unspecified
**Token usage** Unavailable
**Capabilities** File editing, Shell commands, Web documentation research, Unit testing, Browser smoke testing, GitHub CLI
**Chat text** Omitted from public evidence.
**Response / outcome** Added heuristic required, preferred and optional skill cues with ambiguous contexts left as mentions. Synced 157 listings without storing full descriptions. Verified 35 unit tests, a production build and browser smoke flows. Created the public repository and verified the initial CI run succeeded. Cue accuracy has not been independently measured.
**Evidence type** Manual milestone summary
**Artifacts** src/lib/matching.js, src/App.jsx, scripts/sync.mjs, tests/matching.test.js, src/data/jobs.json

## 006-cloudflare-git-deploy · Ship / Test / Automate

**Task** Configure Git-connected Cloudflare Pages and verify the production site.

**Recorded start** Unavailable
**Recorded end** Unavailable
**Model** Unavailable
**Reasoning effort** Unavailable
**Requested model** Unspecified
**Configured effort** Unspecified
**Token usage** Unavailable
**Capabilities** Shell commands, Cloudflare API, GitHub CLI, Browser smoke testing
**Chat text** Omitted from public evidence.
**Response / outcome** Created a Cloudflare Pages project connected to the GitHub repository with automatic production deployments on main. A subsequent push triggered a successful build. The public URL returned HTTP 200 and browser smoke tests passed against production. Build command is npm run build and output is dist.
**Evidence type** Manual milestone summary with deployment and browser checks
**Artifacts** https://job-match-lab.pages.dev/, README.md, .nvmrc, scripts/smoke.mjs

## 007-skill-cue-review · Test / Review / Automate

**Task** Review individual skill cues against a small set of real postings.

**Recorded start** Unavailable
**Recorded end** Unavailable
**Model** Unavailable
**Reasoning effort** Unavailable
**Requested model** Unspecified
**Configured effort** Unspecified
**Token usage** Unavailable
**Capabilities** Workspace inspection, Shell commands, File editing, Regression evaluation, Browser smoke testing
**Chat text** Omitted from public evidence.
**Response / outcome** Reviewed 11 labels across four selected postings. The previous classifier matched 7 and the revised classifier matched 11 on this development sample. Scoped inline cues to individual skills and avoided inferring requirements from examples or certification providers. The sample is small and assistant-labeled. All 38 unit tests, production build and browser smoke checks passed.
**Evidence type** Manual labels with repeatable private-snapshot evaluation
**Artifacts** scripts/review-skills.mjs, evidence/benchmarks/skill-review-cases.json, evidence/benchmarks/skill-review.json, src/lib/matching.js

## 008-ux-accessibility-recovery · Build / Test / Review / Automate

**Task** Simplify the resume workflow and improve mobile, keyboard and failure handling.

**Recorded start** Unavailable
**Recorded end** Unavailable
**Model** Unavailable
**Reasoning effort** Unavailable
**Requested model** Unspecified
**Configured effort** Unspecified
**Token usage** Unavailable
**Capabilities** File editing, Shell commands, Browser automation, Accessibility audit, Unit testing
**Chat text** Omitted from public evidence.
**Response / outcome** Added mobile job details and back navigation, resume target draft preservation, application removal undo, storage warnings and index retry with cached results. Added dialog focus handling and improved contrast. Production-preview UX checks, seven axe states, browser smoke checks, 38 unit tests and the build passed. Automated scans do not establish full accessibility conformance.
**Evidence type** Manual milestone summary with browser and axe checks
**Artifacts** src/App.jsx, src/styles.css, scripts/ux-check.mjs, scripts/accessibility-check.mjs, evidence/benchmarks/accessibility.json, .github/workflows/ci.yml

## 009-requirement-aware-simulator · Build / Test / Review

**Task** Connect requirement cues to the skill simulator and learning-budget planner.

**Recorded start** Unavailable
**Recorded end** Unavailable
**Model** Unavailable
**Reasoning effort** Unavailable
**Requested model** Unspecified
**Configured effort** Unspecified
**Token usage** Unavailable
**Capabilities** File editing, Shell commands, Unit testing, Synthetic benchmarking, Browser automation
**Chat text** Omitted from public evidence.
**Response / outcome** Added a coverage-basis selector. Required-cue mode excludes postings without detected requirements; all-mentions mode includes optional and unclear skills. The planner uses the same basis and reports exclusions. Passed 40 unit tests, 23 synthetic checks, production build, browser UX and accessibility scans.
**Evidence type** Manual milestone summary with automated checks
**Artifacts** src/lib/matching.js, src/App.jsx, tests/matching.test.js, scripts/benchmark.mjs, scripts/ux-check.mjs

## 010-feed-reliability · Build / Test / Review / Automate

**Task** Make feed outages and unverified listing age visible and recoverable.

**Recorded start** Unavailable
**Recorded end** Unavailable
**Model** Unavailable
**Reasoning effort** Unavailable
**Requested model** Unspecified
**Configured effort** Unspecified
**Token usage** Unavailable
**Capabilities** File editing, Shell commands, Live API synchronization, Unit testing, Browser automation, Accessibility audit
**Chat text** Omitted from public evidence.
**Response / outcome** Tracked first and last observations and source health. Retained omitted and unavailable records within bounded windows, hid unverified records by default, and excluded them from simulation. Added outage reporting and recovery tests. A live refresh fetched 157 records; Windows file replacement required a write fallback. All 47 unit tests, build, browser UX and smoke checks, and seven automated accessibility scans passed.
**Evidence type** Manual milestone summary with automated tests and a live feed refresh
**Artifacts** src/lib/freshness.js, tests/freshness.test.js, scripts/sync.mjs, .github/workflows/sync.yml, src/App.jsx, scripts/ux-check.mjs

## 011-form-alignment-review · Understand / Plan / Review / Document

**Task** Compare the supplied submission form with the repository and align lifecycle documentation.

**Recorded start** Unavailable
**Recorded end** Unavailable
**Model** Unavailable
**Reasoning effort** Unavailable
**Requested model** Unspecified
**Configured effort** Unspecified
**Token usage** Unavailable
**Capabilities** Workspace inspection, File editing, Shell commands, Evidence review
**Chat text** Omitted from public evidence.
**Response / outcome** Compared the provided form with AGENTS.md, evidence records, product specification and release setup. Corrected lifecycle labels to match the form. Confirmed 47 unit tests and the production build passed in the preceding verification. Model and usage telemetry remain unavailable in the reviewed records.
**Evidence type** Manual summary of the current review
**Artifacts** docs/EVIDENCE.md, docs/PRODUCT.md, AGENTS.md, evidence/sessions/, scripts/evidence.mjs

## Recent commits

~~~text
5c0e3e1 feat: track feed freshness and recover safely from source outages
9ea3fa8 feat: compare required cues and all mentions in skill scenarios
07a58ae feat: streamline mobile resume flows and verify accessibility recovery
ba0ff80 fix: scope skill requirement cues to individual skills
022125a docs: record verified Cloudflare Git deployment
09879fc docs: link Git-connected Cloudflare Pages deployment
f737bb6 docs: pin Node and configure Cloudflare Pages Git deployment
1289799 ci: update checkout and Node setup actions
2d26f75 feat: show conservative skill requirement signals
f577956 docs: refresh evidence index after public history review
7d1affb fix: direct readers to original role descriptions
b8f37ca fix: publish listing metadata without full third-party descriptions
~~~
