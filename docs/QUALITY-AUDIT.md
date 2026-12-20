# Job quality audit

## Results

The [quality summary](../evidence/benchmarks/quality-summary.json) records the
snapshot time and separates measured results from limitations.

- Field classification improved from 40/50 to 50/50 on a developer-reviewed
  stratified sample. One ambiguous title was excluded. The same sample was used
  for tuning, so this is a regression check.
- Selected skill cues improved from 21/23 to 22/23 on the existing
  [external sample](EXTERNAL-VALIDATION.md). Desirable headings are recognized.
  Alternatives remain mentions when the individual skill is unclear.
- Location exclusions now take precedence over positive country matches.
  Location labels describe the source text, and work authorization still needs
  verification. In this snapshot, 157 recent postings have text supporting
  India, 646 are restricted and 256 are unclear.
- The explorer and simulator group conservative cross-source title, company and
  location matches. Other original links remain visible in job details. Separate
  same-source requisitions and unspecified locations are kept separate.
  The current snapshot has no groups because earlier ingestion removed some
  duplicates. Future syncs retain provider IDs for grouping and history.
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
