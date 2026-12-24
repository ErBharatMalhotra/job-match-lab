# Job quality audit

## Results

The [quality summary](../evidence/benchmarks/quality-summary.json) records the
snapshot time and separates measured results from limitations.

- Field classification improved from 40/50 to 50/50 on a developer-reviewed
  stratified sample. One ambiguous title was excluded. The same sample was used
  for tuning, so this is a regression check.
- A separate review sample selected four SHA-256(id)-ordered records per source
  from postings stored as `Other`. The original classifier mapped 0/25 clear
  cases to an accepted field. The updated rules map 25/25. Eleven ambiguous
  titles were excluded. This sample informed the changes, so it is a regression
  check rather than an independent holdout.
- The source-categorized We Work Remotely listing "Full-Time Video Editor
  (Remote, Overseas)" was stored as Marketing & Content because a broad editor
  rule ran before the specific video-editor rule. The specific rule now takes
  priority, and the indexed record is classified as Design & Creative. The
  field-coverage report reflects this one-record correction. It is a targeted
  regression example, not a new independent accuracy estimate.
- Selecting an older or unavailable alternate provider correctly filtered the
  result row, but the detail panel still showed the primary provider's freshness
  and source link. The detail now follows the selected provider, identifies
  other providers separately, and names the indexed listing that supplies skill
  cues. Saving a grouped result keeps the canonical duplicate key and carries
  the selected provider URL through Applications into the application kit. A
  production-preview browser regression covers both primary and alternate
  provider selections and the saved application path. A later adversarial
  review exposed source-switch behavior for existing applications, grouping
  changes that could create duplicate records or unsave the wrong source, loss
  of original provider URLs, stale kit targets after removal, and hash-route
  URL collisions. Regression checks now cover source-aware application
  identity, provider URL retention, history-preserving undo, kit target cleanup
  and hash-aware URL comparisons. These checks validate local behavior. They do
  not establish external job-posting quality or user outcomes.
- On the 23 December index snapshot, 273 of 694 records stored as `Other` now
  receive another field at runtime. This is the classifier's inferred impact,
  not proof that all 273 labels are correct. The field matrix reports current
  effective counts. Original sources and titles remain unchanged.
- Selected skill cues improved from 21/23 to 22/23 on the existing
  [external sample](EXTERNAL-VALIDATION.md). Desirable headings are recognized.
  Alternatives remain mentions when the individual skill is unclear.
- Location exclusions now take precedence over positive country matches.
  Location labels describe the source text, and work authorization still needs
  verification. In the 23 December snapshot, 146 recent postings have text
  supporting India, 605 are restricted and 214 are unclear.
- The explorer and simulator group conservative cross-source title, company and
  location matches. Other original links remain visible in job details. Separate
  same-source requisitions and unspecified locations are kept separate.
  3,441 displayed groups include 138 cross-source groups in this snapshot.
  Future syncs retain provider IDs for grouping and history.
- A bounded [link sample](../evidence/benchmarks/link-health.json) checked two
  postings per source. 20 were reachable, none returned 404 or 410, and four
  were inconclusive. A reachable page does not confirm a vacancy is open.

## Reproduce

~~~powershell
npm test
npm run review:fields -- --baseline
npm run review:fields -- --check
npm run report:quality
npm run audit:links
~~~

The field baseline requires the original Git commit. Skill replay requires the
privately held, hash-checked snapshot described in [external validation](EXTERNAL-VALIDATION.md).
Use `node scripts/evaluate-external-validation.mjs --current --output .evidence-private/quality-replay.json`
when it is available. Link checks use bounded public HTTPS requests, limited
redirects and timeouts. Blocking and transient errors remain inconclusive.
The weekly GitHub workflow saves a sampled report and flags 404 or 410 results
for review. It never marks a job closed automatically.

## Limits

The labels and tuning were done by the same developer assistant. These results
do not establish independent accuracy or hiring outcomes. Grouping can miss
variants and can combine distinct requisitions with identical public metadata.
Inspect the original listings before applying. A source may provide incomplete
skill text. Changes to extraction rules apply to newly fetched descriptions at
the next scheduled sync.
