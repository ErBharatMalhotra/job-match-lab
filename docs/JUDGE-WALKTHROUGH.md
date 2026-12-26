# 90-second judge walkthrough

For the simplified first-time flow and a reproducible indexed example, see
[First steps](FIRST-STEPS.md).

Open the [Apply now or learn first dashboard](https://job-match-lab.pages.dev/#decision).
The initial profile is illustrative. Choose a country and confirmed skills
to explore your own scope. The profile remains in browser storage.

1. **0–20 seconds** — Show the sample profile, country and coverage basis.
   Explain that the dashboard uses recently observed listings and detected cues.
2. **20–40 seconds** — In Why this plan changes coverage, inspect one listing,
   its current cues, hypothetical additions and original source link. If no
   examples appear, narrow the role or adjust the budget. Compare planning
   strategies and inspect the source sensitivity when data supports it.
3. **40–65 seconds** — Open Check skill-plan stability and select a skill.
   Show the nearest whole-hour estimate that changes the recommendation and
   the gained or lost examples. Apply an estimate if relevant.
4. **65–90 seconds** — Show the cheapest next step and its budget limit
   warning when relevant. Return to a listing and open Tailor resume.
   Use confirmed facts and save the application locally.

Counts vary with the indexed postings and selected profile. Skill coverage
cannot establish work authorization, vacancy status or hiring probability.

For an optional deeper demonstration, run **Search beyond the top 16 skills**,
inspect the search limits and select **Use this plan in the dashboard**.
Show **Restore standard plan** and explain that the selection is hypothetical
and session-only. Changing the scope, estimates or planning data resets it.
The [adoption review](ADOPTION-REVIEW.md) records the defects found and fixes.

For a source-correction demonstration, open a listing in Explore remote jobs
and expand **Review or correct signals**. Compare a source cue with a local
review. The status message names the skill and action. Then open the planner to
see the changed comparison. Remove the correction afterward. A changed listing
fingerprint deactivates old reviews.
See [listing signal review](LISTING-SIGNAL-REVIEW.md) for the limits.

For a repeatable browser walkthrough, start `npm run preview` after
`npm run build`, then run

~~~powershell
node scripts/judge-demo.mjs --screenshots
~~~

Screenshots are written to the ignored `.evidence-private/judge-demo/`
folder. Set `APP_URL` to check the live site. This script uses an illustrative
profile and checks the budget comparison and source inspection.
