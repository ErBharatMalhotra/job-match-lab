# Apply now or learn first

## Observed continuity comparison

The optional **Compare continuity plan** action searches the same top-16 skill
pool for the greatest number of newly covered primary listings that retain a
matching, covered observation after any single provider is removed. Ties favor
more newly covered primary listings, then fewer estimated hours. The search
uses the same budget and title, field and country scope as the dashboard.

Each observation needs a successful recent sighting, a safe link, supported
location and covered cues. Alternates must share the normalized listing key.
An alternate may already have been covered before learning. Unverified
observations do not contribute to survival counts. The comparison can be
adopted as a hypothetical plan without changing confirmed skills.

The result is exact within the candidate pool for this definition. Matching keys
do not establish identical requisitions or independent providers. The existing
primary-provider planning goal and source sensitivity retain their own counts.
The comparison is unavailable when fewer than two providers have usable evidence
in the candidate pool.

The [frozen index audit](../evidence/benchmarks/observed-resilience-audit.json)
compares the continuity plan with the primary-provider plan on 18 illustrative
country, field and cue-basis scenarios. Twelve had sufficient provider evidence
for comparison. None improved the worst-loss count in this sample. Eight of the
compared scenarios had at most two additional listings. The result does not establish
a general benefit. The report also checks the optimizer against direct scoring
and exhaustive search over up to eight candidates. Reproduce it with
`node scripts/evaluate-observed-resilience.mjs --check` using the recorded Git
revision. CI fetches that revision when needed.

The cheapest next step keeps the selected skills fixed and checks all
comparable postings for the lowest incremental learning cost. When provider
data permits, its explanation also shows the change in coverage after removing
the largest provider. A larger budget can select a different combination.
Equal coverage and hours are resolved by candidate mask order, which can
favor a combination with more skills.

Open [the dashboard](https://job-match-lab.pages.dev/#decision) from the sidebar
or the explorer's main button. Edit the local profile, choose a field or role,
and set a learning budget. Skill-hour estimates and scope stay in this browser.
Reset plan restores the default settings.

## Compare career scenarios

Below the dashboard, compare three independently editable countries, role
titles, fields and hour budgets. The initial budgets are 0, 10 and 40 hours.
Run Compare scenarios to save the inputs and calculate results. Changed inputs
remain a draft until compared again. Reset scenarios copies the current
dashboard scope into the defaults. The current profile, coverage basis and
skill-hour estimates apply to every scenario.

Each result shows current and additional covered listings, estimated hours,
selected skills, per-skill contributions and uncertainty counts. Expand the
source listings to inspect detected cues and missing skills. The count outside
scenario 1 compares listing IDs with its combined current and planned set.
Different countries and roles can have different sample sizes.

## Record skill evidence

After replacing the sample profile, record a real example and explicitly
confirm the skill. This adds the skill to the local profile and recalculates
comparisons. Evidence is self-reported, with no independent verification.
Removing an evidence note leaves the profile skill unchanged. Use Edit profile
to remove the skill too. Avoid confidential information in notes.

Scenario settings and evidence stay in browser storage. Clearing browser data
removes them. The planner never adds hypothetical skills to the profile.

## How the comparison works

The dashboard considers recently observed, grouped listings with location text
that supports the selected country. It compares detected required skill cues by
default. Users can opt into all mentions, which can include optional skills.
Listings with unclear or restricted locations and listings without relevant
skill cues are counted separately.

Apply now lists postings whose detected required cues are covered by the
confirmed profile. Learn first lists additional postings covered by the
selected hypothetical skills. Each card links to its source and supports
saving an application or opening the resume studio. In mentions mode the
current list is called Review now.

The planner considers the 16 most frequent missing skills in scope. Subset sums
evaluate every combination within the user-supplied hour budget, maximizing
additional covered postings and then minimizing estimated hours within the pool.
The lower bound is the selected plan's count. An upper bound adds the number of
individually affordable postings requiring omitted skills, capped by the total
individually affordable postings. Equal bounds prove maximum coverage across
all detected skills. The minimum-hour tie break is guaranteed within the pool.
A skill's
contribution is the number of newly covered postings lost when it is removed
from the selected combination. Contributions can overlap.

Planning goal can also prioritize coverage after the largest contributing
primary provider is removed. The planner breaks ties by total coverage and
then estimated hours. It falls back to the coverage goal when provider data
is insufficient. Source sensitivity shows the observed provider counts.
Provider labels can overlap through syndication. See the
[source resilience study](SOURCE-RESILIENCE.md) for results and limitations.

## Skill-plan stability

Expand **Check skill-plan stability** and choose a candidate skill. The
planner varies its estimated hours from 1 to 1,000 in whole-hour steps while
keeping all other estimates, the budget and the goal fixed. It shows the
nearest whole-hour estimate that changes the current recommendation, ranges
with the same recommendation, and examples of gained and lost postings.
Use the estimate button to apply a value explicitly. Fractional changes
between grid points are not tested. The comparison uses the same 16-skill
candidate pool as the main planner and measures detected cues.

Analyze budget trade-offs to compare fixed budgets and the current budget.
Each step reports gained and lost posting IDs, net coverage and net gain per
ten additional budget hours. A larger budget can replace a skill combination,
so individual postings can drop out. The same candidate pool is used at every
step. Discrete gains can be uneven.

Skill cues, estimates and location text are incomplete. The output cannot
establish work authorization, qualifications, vacancy status or hiring
probability. Some fields have very few postings with explicit required cues.
Review the source and use mentions mode only with that limitation in mind.
All-fields comparisons can mix unrelated roles.

## Verification

Expand **Compare planning strategies** to compare the combination planner with
frequency-first and cheapest-first choices using the same scope, budget and
hour estimates. The comparison shows listings covered by only one strategy,
with provider links. Greedy strategies rank all detected missing skills while
the planner searches up to 16. Results can differ because of that limit.
Each strategy can be selected for the current session. Its comparison also
shows coverage after removing the largest known provider when assessable.
Selection changes the hypothetical plan only. Restore the standard plan to undo
it. Scope or estimate changes reset the selection.

~~~powershell
npm test
node scripts/evaluate-decisions.mjs --write
node scripts/evaluate-scenarios.mjs --write
npm run build
~~~

The [decision benchmark](../evidence/benchmarks/decision-plans.json) uses
synthetic profiles on the dated stored index. An independently implemented
subset enumeration checks the selected plan and its counts. The tests also
cover exclusions, missing cues, budget limits, profile settings and browser
flows. These checks do not measure human outcomes.

The [scenario benchmark](../evidence/benchmarks/opportunity-scenarios.json)
checks budget bounds, location support, cue coverage and monotonicity across
fixed-scope budgets on synthetic profiles. The optimizer remains limited to
16 frequent missing skills, with a coverage bound for omitted skills.

The browser checks exercise desktop and mobile, saved settings, navigation,
source links, application saving and resume handoff. Accessibility checks
cover selected rendered states. Manual assistive technology testing remains
useful before a broader launch.

## Per-listing decision guide

Open a listing to see the decision guide. It first checks freshness, then the
profile, location evidence and explicit required cues. A covered result asks
you to review the source before applying. Preferred cues are shown separately.
A missing cue means it is not confirmed in the local profile. The guide cannot
establish eligibility or hiring probability.

The [decision invariant report](../evidence/benchmarks/opportunity-review.json)
checks five synthetic profiles against the stored index. The
[selected cue review](../evidence/benchmarks/decision-cue-review.json) checks
nine required cues and one alternative across five newly fetched postings.
Six required cues were detected and three remained mentions. The labels were
prepared by the assistant before classification and are not independent human
review. The private source snapshot is excluded from Git. To repeat the
comparison locally, provide that snapshot to
`node scripts/evaluate-decision-cues.mjs <snapshot-path>`.

## Simultaneous learning estimate stress test

The decision dashboard can test all skill upper-hour estimates together. Unedited
bounds default to 125% of the nominal estimate, capped at 1,000 hours. Users
can edit and save bounds locally, or reset them. Bounds are floored at the
nominal estimate. The current plan is checked against the budget and compared
with a standard top-16 plan optimized using the upper estimates. The view
shows gained and lost source listings and can adopt the alternative for the
current session. The decision brief includes explicitly saved bounds.

This is a scenario calculation using additive user estimates, not a prediction
of learning time. It assumes all upper bounds occur together and does not
establish that the alternative is globally optimal outside the candidate pool.

## Employer concentration

The dashboard compares the active plan's additional listings by employer name
as supplied by the source. It shows how many named listings remain after
removing the largest named group, links examples and compares the same metric
with the frequency-first and cheapest-first strategies. Unnamed listings are
reported separately and excluded from the removal calculation. Names can
represent agencies, subsidiaries or spelling variants.

The [frozen evaluation](../evidence/benchmarks/employer-concentration.json)
uses six synthetic profiles on a recorded index revision. Two scenarios had
at least two named employers in the selected plan. One had a single named
employer and three had no additional listings. The comparison does not
establish hiring outcomes or market-wide usefulness. Reproduce it with
`node scripts/evaluate-employer-concentration.mjs --check` using a checkout
that includes the recorded source revision.
