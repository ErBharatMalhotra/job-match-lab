# 90-second judge walkthrough

Open the [Apply now or learn first dashboard](https://job-match-lab.pages.dev/#decision).
The initial profile is illustrative. Choose a country and confirmed skills
to explore your own scope. The profile remains in browser storage.

1. **0–20 seconds** — Show the profile, country and coverage basis. Explain
   that the dashboard uses recently observed listings and detected skill cues.
2. **20–40 seconds** — Compare Apply now with Learn first. Change Planning
   goal to keep coverage after one source is removed. Inspect Source sensitivity
   and provider counts when available. Explain the fallback if data is sparse.
   Expand Compare planning strategies to inspect baseline results and links.
3. **40–65 seconds** — Open Check skill-plan stability and select a skill.
   Show the nearest whole-hour estimate that changes the recommendation and
   the gained or lost examples. Apply an estimate if relevant.
4. **65–90 seconds** — Show the cheapest next step and its budget limit
   warning when relevant. Return to a listing and open Tailor resume.
   Use confirmed facts and save the application locally.

Counts vary with the indexed postings and selected profile. Skill coverage
cannot establish work authorization, vacancy status or hiring probability.

For a repeatable browser walkthrough, start `npm run preview` after
`npm run build`, then run

~~~powershell
node scripts/judge-demo.mjs --screenshots
~~~

Screenshots are written to the ignored `.evidence-private/judge-demo/`
folder. Set `APP_URL` to check the live site. This script uses an illustrative
profile and checks the budget comparison and source inspection.
