# Practice to job validation

The [frozen sample](../evidence/benchmarks/practice-validation-fixture.json)
was collected on 23 December 2026 using six bounded public feed requests.
Himalayas contributed 96 postings and Jobicy contributed none after exclusions.
The collector excluded current index IDs, URLs and company/title pairs, plus
those from two prior public study fixtures. Related roles can still overlap.
Only attributed posting metadata and derived skill cues were published.

Run `node scripts/evaluate-practice-validation.mjs --check` to reproduce the
[report](../evidence/benchmarks/practice-validation.json) offline. Collection
is manual and must respect provider access guidance. The collector creates a
new file and is never run by CI.

The evaluation uses six illustrative profiles, two lab skills, six countries
and two cue modes. The 72 scenarios overlap. Of 66 distinct location-supported
postings with relevant cues, two distinct postings became fully covered in at
least one scenario. Fifteen scenarios had new full coverage. The other 57 did
not. Both newly covered postings received a higher synthetic resume coverage
score after an explicit hypothetical confirmation. Some scenarios improved a
skill match while other detected gaps remained.

The evaluator checks the simulator's sets and ATS weights against separate
calculations, checks rejected practice results and verifies that unconfirmed
skills cannot be appended. It uses the app's geography parser and detected
skill cues. This is an implementation check, not an independent assessment of
geography or extraction accuracy. Practice passes and resumes are synthetic.
The sample contains no evidence of learning, hiring outcomes, human usability,
or superiority over competing products.
