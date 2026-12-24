# Listing signal review

Open a listing in Explore remote jobs and choose **Review or correct signals**.
Check the original source before marking a skill required, preferred, optional,
mentioned or excluded. A missing recognized skill can be added as a local
mention and then reviewed. Use the source signal or remove all corrections to
undo changes.

The explorer, skill simulator and decision planner share the same effective
signals. The listing detail retains the source label, and plan explanations
identify locally reviewed skills. A review is self-reported and does not
verify eligibility or the employer's requirements.

The disclosure control identifies its panel and exposes its expanded state.
Changes announce the affected skill and local action through a polite status
message. This supports assistive-technology feedback, though actual speech
output still needs a manual screen-reader check.

The decision dashboard also compares source-only and locally reviewed coverage
for the same selected skills. It lists coverage changes and keeps the plan fixed
for this comparison. The source-only plan is not re-optimized.

Reviews are scoped to the current browser workspace and included in its
private backup. They are attached to the primary listing ID and a fingerprint
of the observed listing. A changed title, URL, company, source, location,
description hash or extracted cues makes the previous review inactive.
If a provider supplies no description hash, changes outside these fields
cannot be detected. A different primary listing is reviewed separately.

Run `node scripts/listing-review-check.mjs` against a production preview to
check correction, planner propagation, persistence, changed-listing handling
and reset. It also checks the disclosure relationship and action-specific
status messages. Unit tests cover source preservation, invalid labels, backup
compatibility and account isolation.

Run `node scripts/validate-listing-review.mjs --check` for the deterministic
reference study. It compares 300 synthetic scenarios and 6,000 postings with
an independent fixture calculation and the planner. It includes stale reviews,
coverage gains and losses. Regenerate the report with `--write` after reviewing
intentional changes. This check does not measure hiring outcomes or usability.
