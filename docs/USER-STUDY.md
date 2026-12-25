# Workflow validation

## Automated walkthrough

The [local report](../evidence/benchmarks/persona-walkthrough.json) and
[live report](../evidence/benchmarks/persona-live.json) record three synthetic
profiles and five browser tasks per profile. The tasks cover
profile setup, finding and saving a posting, editing a resume, persisting an
application status and comparing learning budgets. Timings measure browser
automation. Human completion, comprehension and satisfaction remain unmeasured.

Run against a local production preview or the live site

~~~powershell
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
# In another terminal
node scripts/persona-walkthrough.mjs
~~~

Set `APP_URL` to test another deployment and `WALKTHROUGH_OUTPUT` to choose a
report path. Use an isolated browser context. The script saves synthetic data
only in that context and never submits an application.

## Human walkthrough

Invite a volunteer who wants remote technology work. Explain that participation
is optional, that they can stop at any point, and that no resume or contact
details need to be shared. Ask for permission before taking anonymous notes.
Use a fresh browser profile and ask the participant to do these tasks
without coaching first.

1. Set a country and confirm a few skills they actually have.
2. Find a relevant posting and explain its location and skill evidence.
3. Save it, prepare a resume using only truthful experience, and find the
   saved application again.
4. Compare two learning budgets and explain what the additional posting count
   means.

For each task, record completed independently, completed with help, or
not completed. Note confusing language and any errors. Ask what they would
change and whether they would use it again. Keep notes private until reviewed.
Do not collect names, emails, resumes or application links.

Use the following template for each consenting participant.

~~~text
Anonymous session code:
Consent to anonymous notes: yes / no
Task 1:
Task 2:
Task 3:
Task 4:
Confusing points:
Suggested improvement:
~~~

No human sessions have been completed or claimed in the current evidence.

The [25 December live audit](../evidence/benchmarks/live-journey-audit-20261225.json)
ran all five tasks for each of three synthetic profiles against production.
All 15 tasks passed. The deployed revision and asset hashes were verified
separately. This is browser automation evidence and does not measure human
usability or hiring outcomes.

The [live accessibility audit](../evidence/benchmarks/live-accessibility-audit-20261225.json)
scanned 22 selected desktop and mobile states with axe-core and reported no
violations. The deployed revision was checked separately. Automated rule passes
do not establish WCAG conformance or verify spoken announcements.

## Release workflow audit

The [live release audit](../evidence/benchmarks/live-release-flow-20261225.json)
verified the deployed revision and all 34 assets before and after the ATS,
practice and backup browser checks. The tests use isolated synthetic browser
data. They do not submit applications or measure human usability.

To check a deployment, run `node scripts/audit-live-release.mjs --revision
<full-commit-sha> --output <report-path>`. The revision must be deployed.
Set `APP_URL` to another public HTTPS deployment if needed. The script fails
if the deployed revision differs before or after the browser checks.
