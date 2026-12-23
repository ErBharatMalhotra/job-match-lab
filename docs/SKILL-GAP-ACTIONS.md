# Skill gap actions

The simulator shows postings that improve after a hypothetical skill is added
and still have detected gaps. It ranks remaining skills by the number of
partially improved postings they would fully cover, then by mentions. A skill
can appear in multiple postings and counts can overlap. Source links open the
original listing. Preview changes only the scenario.

Where an exercise exists, Practice opens a matching JavaScript or SQL lab or
one of six original self-review exercises. Guided drafts and checklist choices
stay in the browser workspace. Returning restores selected skills, field,
coverage basis, learning budget and cost estimates. Simulating a practiced
skill keeps it hypothetical. Self-review does not certify proficiency.

## Validation

Run `node scripts/evaluate-skill-gap-actions.mjs --check` to reproduce the
[report](../evidence/benchmarks/skill-gap-actions.json) against the frozen
[96-posting sample](../evidence/benchmarks/practice-validation-fixture.json).
The script compares results with a separate set calculation across 72
overlapping synthetic scenarios. 27 scenarios had partial improvements,
covering 11 distinct postings. 24 scenarios had at least one linked practice
skill. The sample came from one accepted source and does not establish
learning, hiring outcomes or real-user demand.

The browser check `node scripts/skill-gap-actions-check.mjs` exercises
preview, guided draft persistence, return, hypothetical simulation, profile
isolation and mobile width against a synthetic posting. Run it with the
production preview server or set APP_URL to a deployed site.
