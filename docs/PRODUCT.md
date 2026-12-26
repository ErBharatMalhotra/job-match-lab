# Product specification

The default [first-time flow](FIRST-STEPS.md) introduces the core experience
before users open the detailed tools.

See [Interactive career views](CAREER-VISUALIZATIONS.md) for the optional 3D
explorer, simulator and application views and their data limitations.

Job Match Lab is an independent remote-job discovery and application workspace.
Its main interaction compares the skill mentions in real postings with a
user's confirmed skills and hypothetical additions.

## Initial audience
Remote job seekers across disciplines, with field and country filters and explicit uncertainty.
The country selector supports 24 countries with explicit location matching.
Worldwide listings can support multiple countries. Unclear region labels remain
unknown, and country support does not establish work authorization.

## Complete flow
1. Browse fresh, attributed postings from scheduled public feeds.
2. Set a country and confirmed skills locally.
3. Inspect skill mentions and location evidence on each posting.
4. Simulate additional skills and inspect the postings whose skill coverage changes.
5. Create a tailored resume from user-confirmed facts, print to PDF, and track an application.

Sample resume previews cannot be saved, sent to the ATS checker or printed.
Browser print also hides sample claims. Removing a skill during manual profile
editing removes its associated proof so re-adding it requires a fresh review.
6. Compare skill combinations under an editable learning-hour budget.

Explorer and saved searches match every query word across the indexed title,
company, field and skills. Word order and accents are normalized, and common
technology punctuation is preserved. Recognized single-word skill names match
whole words, while other terms support partial matching. Results still need review.
Equivalent reordered searches are deduplicated.

Users can review a listing's extracted skills against the original source and
locally correct, exclude or add signals. The explorer, simulator and decision
planner use the same reviewed signals. The original cues remain visible.
Corrections apply to the selected provider's listing version and become inactive
when its description hash, title, URL or extracted cues change. Grouped roles
retain each provider's own cues. Source-filtered search, details and saved
application snapshots use the selected provider's metadata. Corrections are
included in the private workspace backup and scoped to the current workspace.
In job details, the source selector can inspect each possible cross-source match
without changing the results filter. Saving, reviewing signals and opening the
application kit use the selected observation. Matching titles do not establish
that two postings are the same requisition.
Explicit requirement-label disagreements appear in job details with source links.
Missing cues do not count as disagreements. Decision replay stores one local
snapshot of covered listing IDs and assumptions in the workspace backup. It
compares gains, losses and transitions against the current plan without claiming
that a scope or index change caused a particular result.

## Boundaries
- A skill mention is not necessarily a mandatory requirement.
- Skill coverage is not a hiring probability or proof of eligibility.
- Country evidence does not establish work authorization or time-zone fit.
- No automatic applications or fabricated achievements.
- Source coverage depends on provider permissions and availability.

The public job snapshot is cached in IndexedDB when available. A legacy
localStorage snapshot is removed only after an equal or newer snapshot has been
committed to IndexedDB. If IndexedDB is unavailable, the legacy cache remains
usable and a successful network fetch still works. Private workspace data stays
in its existing localStorage namespace.

Resume imports are parsed locally. For an existing profile, reviewed skills and
experience are added by default, with duplicate entries skipped. Users can
choose replacement and opt out of individual detected profile fields. Sample
profiles discard example claims when importing. Review remains necessary
because text extraction and field detection can be incomplete.

Saved applications can compare their stored listing snapshot with the same
provider's latest recent indexed observation. Users explicitly save reviewed
changes, preserving application status and activity. Missing or failed feeds
leave vacancy status unknown. Description changes are detectable only when both
snapshots have fingerprints.

Applications can retain user-confirmed text receipts for the materials actually
submitted. A saved resume version can provide editable starting text. Receipts
remain in the local workspace and its private backup. Recording one does not
send an application or change its status.

An optional line comparison shows additions and removals between a receipt's
submitted resume text and the current saved workspace preview. It compares text
only, normalizes line endings, and treats moved lines as additions and removals.
It is unavailable above 500 lines or 50,000 characters per resume.

## Milestones
1. Research, source permissions, data adapters and evidence setup.
2. Search, filtering, location evidence and skill simulation.
3. Resume editor, PDF printing, application tracking and job changes.
4. Regression tests, benchmark, accessibility, deployment and submission.

## Location review
Run `npm run review:locations` for the small hand-labeled location review.
Cases use location strings from the stored feed snapshot, with explicit expected
labels. Repeated postings test different countries. This checks text handling,
not work authorization or hiring outcomes. The sample is not representative.

## Requirement signals
The explorer shows conservative cues for required, preferred and optional skills
when text provides a recognizable phrase or heading. Conflicting cues remain
mentions. These are heuristic signals and need verification on the original
listing. The simulator defaults to detected required cues and can also compare
all mentions. Postings without required cues are excluded in required mode.
The budget planner uses the same selected basis.

## Skill cue review
A small hand-labeled review is recorded in
`evidence/benchmarks/skill-review.json`. It covers 11 labels across four selected
Himalayas postings. The sample was labeled during development and has no
independent review. It is not a market-wide accuracy estimate.

To rerun, supply a privately held JSON snapshot containing records with
`id`, `title` and `description`. Use
`node scripts/review-skills.mjs --snapshot <private-file>`. An optional
`--baseline <module-file>` compares an earlier implementation. The report
contains labels and posting IDs only. Source text can change and is not
included in the public repository.

## Browser quality checks
With the dev server running, run `npm run test:ux` and `npm run test:a11y`.
Set `APP_URL` to check a preview or deployed site. Playwright needs Chromium
or a supported local Chrome/Edge executable. Install Chromium with
`npx playwright install chromium` if needed.

The UX checks cover keyboard dialog handling, application undo, resume target
switching, invalid imports, mobile details, network retry, cached results,
blocked browser storage and preservation of a simulator plan across its
one-minute freshness clock. Source-filter checks verify that selected-provider
freshness and links stay aligned through the detail view, while skill cues name
their indexed listing. Axe scans nineteen rendered states. Its report is
`evidence/benchmarks/accessibility.json`. Automated checks cover only part of
accessibility. Broader screen-reader and manual testing remain useful.

Saving a grouped listing from a selected source preserves the canonical role
identity for duplicate handling while retaining the selected provider URL for
the saved application and its application kit.

## Feed freshness
See [feed sources and conditions](FEED-SOURCES.md) and the [coverage report](../evidence/benchmarks/feed-coverage.json) for the current source mix and field counts.

The latest successful feed observation is tracked separately from a source
check. The default explorer and simulator use observations no older than 48
hours. The explorer can include retained records with an explicit status.
Omitted records are retained up to 7 days from the last observation and
failed-source records up to 14 days. A reobserved record returns to the
recent set. Feed omission never establishes closure.

Targeted source recovery preserves the full-sync timestamp and leaves other
sources' observations unchanged. See [feed sources](FEED-SOURCES.md).

## Learning budget comparisons

The planner compares half, current and double the available hours, capped at
1,000 hours. The skill simulator uses eight candidate skills and the same
coverage basis for each plan. The decision dashboard evaluates up to 16.
Each plan explains how many newly covered postings would be lost without each
selected skill. Counts can overlap. The result describes the indexed sample and
user-entered hour estimates. It does not predict hiring outcomes.

The deterministic optimizer tests compare its objective with an independently
implemented exhaustive oracle on generated small cases. These checks validate
the implementation over the fixture domain and do not measure user outcomes.

Run `npm run evaluate:plans` to evaluate illustrative profiles against the
stored posting snapshot and write `evidence/benchmarks/learning-plans.json`.
The evaluator compares each plan with a separate recursive exhaustive oracle
over the same candidate pool. CI uses `--check` to avoid rewriting the report.
The report uses assumed learning costs and does not establish real user outcomes.

## Quality review

See [the quality audit](QUALITY-AUDIT.md) for field and skill benchmarks,
conservative cross-source grouping, location exclusions and sampled link checks.
The [fresh planner audit](PLANNER-AUDIT.md) records selected cue labels and
their limitations.

## Decision dashboard

Cheapest next step keeps the current plan fixed. It checks each comparable
posting's remaining missing skills, including skills outside the 16 candidates,
and shows the lowest estimated cost, spare budget and a source link. Ties use
the first matching posting. Changing the existing plan may give a cheaper route.

The [Apply now or learn first dashboard](DECISION-PLANNER.md) compares current
coverage with a budgeted skill plan and links to the underlying listings.
Its plan explanation shows up to three newly covered listings, the cues already
covered and the hypothetical additions, with links to the original sources.
Examples prioritize listings with some existing cue coverage, then fewer missing
cues and more existing cues. Each example has a distinct missing-skill set.
Listing ID breaks ties. The profile remains unchanged until the user explicitly
edits it.

The [external skill holdout](SKILL-HOLDOUT.md) reports selected-cue agreement and limitations on fresh Greenhouse postings.

See [qualification detection review](QUALIFICATION-REVIEW.md) for comparison results and limitations.

## Decision guide

Each listing provides a source-linked decision guide covering freshness,
profile confirmation, location and detected required and preferred cues.
Sample profiles and uncertain evidence are labeled. The guide cannot verify
qualifications, work authorization or vacancy status.


## Resume and LinkedIn PDF import

Users can import a PDF, DOCX or TXT from Edit your profile or Resume studio.
The browser extracts recognizable name, headline, contact, country, education,
experience and skills into an editable review. Applying the review updates
the local workspace. Existing fields without detected values are preserved,
and sample claims are cleared. Suggested skills need user confirmation.

LinkedIn sign-in provides the account name and identifier. Full work history,
education and skills are not available through the configured OIDC scopes.
Users can upload their own LinkedIn Save to PDF export for those fields.
Text-based two-column PDFs are supported heuristically. Scans, unusual layouts,
unsupported languages and unrecognized skills may need manual corrections.
No resume is uploaded to the server. Only explicitly saved account profile
settings are synced under the account feature.
If the account service cannot be reached, the workspace stays available locally
and the account panel offers a retry. A recovered signed-in identity reloads
the page before its private browser workspace is opened. An unavailable service
is distinct from a provider that has not been configured.

For a selected target role, Resume studio also compares recognized job skill
names with the user's skills list and each supplied experience bullet. It shows
the exact matching bullet text, skills that appear only in the skills list,
and skills with no recognized text match. The check runs in the browser and
does not add or rewrite resume claims. A match is a vocabulary signal, not proof
of proficiency. Projects, volunteering, education and other evidence may be
outside the supplied bullet list.
The check also follows the current draft's included bullets and wording changes.
It distinguishes unchanged text, edited draft claims needing review, and master
experience absent from the draft.

## Assessment practice

The Assessment practice page offers nine original multiple-choice packs with
45 questions covering Amazon, Google, Microsoft and Meta preparation themes,
SHL-style numerical reasoning, Codility-style programming reasoning, analytics,
business and operations. Linked public preparation resources provide context
for the topics. These are independent exercises, with no affiliation or claim
to reproduce actual assessments. Coding questions do not execute code.

Study mode has no timer. Timed mode lasts six minutes and continues while the
user is away. Attempts can be resumed locally, and completed attempts show
answer explanations and a score for the questions attempted. The workspace
keeps up to 30 results in browser storage, scoped to the signed-in workspace
when applicable. Results are not shared with employers or used as hiring predictions.

### Company paths and executable lab

Company paths cover 50 employers with one suggested role per employer.
Each path combines shared foundational exercises, scenario-specific prompts
and an original role exercise with a self-review checklist. Published process
examples appear where a specific public guide was reviewed. Other paths link
to a public overview and leave exact rounds unverified. Examples can be
regional or historical and actual hiring steps vary. The exercises are
independent and have no employer affiliation.

Responses and code drafts stay in the local practice workspace. Written
responses use a self-review checklist. Work preferences have no hiring score.
The separate lab includes three JavaScript tasks and three SQLite tasks.
JavaScript runs in a sandboxed, time-limited worker. SQLite runs locally in
a worker using sql.js. Tests are for practice and are visible to the browser.
The [source register](COMPANY-PATHS.md) records published examples and gaps.
Regenerate it with npm run report:companies after reviewing source changes.

The [question bank and ATS checker](QUESTION-BANK-ATS.md) extend practice with 1,450 parameterized exercises and local resume coverage review.

The [skill gap actions](SKILL-GAP-ACTIONS.md) show partial progress, ranked
next skills and matching practice while keeping scenario skills hypothetical.

Provider-filtered saved searches track the selected provider's posting ID.
A newly published provider observation can appear as a new match even when a
different provider's matching role was previously seen. All-source searches
continue to deduplicate grouped roles. Previously saved seen IDs are retained
because their original observation context cannot be reconstructed.

When a search returns no roles, the explorer offers filter changes with counts
from the current index. It checks one- and two-filter changes first, then offers
a broader reset if needed. Older or unverified observations require an explicit
selection. Suggestions are delayed while typing and are not applied automatically.

The decision dashboard can download a local Markdown brief containing the
current scope, confirmed skills, hypothetical plan, observed listing links and
limitations. Names, resumes and experience bullets are excluded. Review the
country, role filter and skills before sharing the file. The download is a
snapshot and does not update when the index changes.

The explorer suppresses personal overlap scores and profile-based ranking while
the sample profile is active. Starting profile editing clears example claims.
Select a country and confirm your own skills, or review a local resume import.

Legacy saved listings may lack extracted skill metadata. Resume studio
shows no recognized skills for these snapshots and preserves the saved
application. The backup browser check covers restoring and opening such a role.

## Search input and browser timing

Search accepts comma, semicolon and pipe separated terms as well as spaces.
All terms still need to match. Technical punctuation in C++, C#, Node.js and
CI/CD is preserved. Equivalent saved searches are deduplicated.

After building and starting the preview, run
`node scripts/search-browser-check.mjs`. Set `APP_URL` to check another
deployment. The script checks separator equivalence and measures the interval
from an input event to the second animation frame in a local browser. This
measurement includes the harness and is not a field performance metric.
