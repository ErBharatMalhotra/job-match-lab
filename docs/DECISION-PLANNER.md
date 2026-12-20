# Apply now or learn first

Open [the dashboard](https://job-match-lab.pages.dev/#decision) from the sidebar
or the explorer's main button. Edit the local profile, choose a field or role,
and set a learning budget. Skill-hour estimates and scope stay in this browser.
Reset plan restores the default settings.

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

The planner considers the eight most frequent missing skills in scope. It
enumerates their combinations within the user-supplied hour budget, maximizing
additional covered postings and then minimizing estimated hours. A skill's
contribution is the number of newly covered postings lost when it is removed
from the selected combination. Contributions can overlap.

Skill cues, estimates and location text are incomplete. The output cannot
establish work authorization, qualifications, vacancy status or hiring
probability. Some fields have very few postings with explicit required cues.
Review the source and use mentions mode only with that limitation in mind.
All-fields comparisons can mix unrelated roles.

## Verification

~~~powershell
npm test
node scripts/evaluate-decisions.mjs --write
npm run build
~~~

The [decision benchmark](../evidence/benchmarks/decision-plans.json) uses
synthetic profiles on the dated stored index. An independently implemented
subset enumeration checks the selected plan and its counts. The tests also
cover exclusions, missing cues, budget limits, profile settings and browser
flows. These checks do not measure human outcomes.

The browser checks exercise desktop and mobile, saved settings, navigation,
source links, application saving and resume handoff. Accessibility checks
cover selected rendered states. Manual assistive technology testing remains
useful before a broader launch.
