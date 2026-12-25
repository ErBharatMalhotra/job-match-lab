# Job seeker workspace

## Available

- **Saved searches** stores explorer filters and the IDs already observed. New
  matches appear in the workspace when a refreshed index is loaded. Marking
  matches seen updates the local baseline. Alerts do not send email or push
  notifications and do not run in the background.
- **Application kit** opens from a listing or saved application. Opening it
  saves the role locally. Each role has editable cover-letter, follow-up and
  thank-you drafts, a checklist, interview practice notes and a calendar
  export. Drafts use supplied experience and leave placeholders for review.
- **Applications** shows status totals and filters by status, role or company.
  Status changes are made by the user.
- **Apply or learn** compares detected skill coverage under a learning budget.
  See [the planner](DECISION-PLANNER.md) for its assumptions.

Data stays in browser storage. Clearing it removes drafts, searches and
applications. Calendar files use the device time zone and must be imported.
The workspace does not submit applications or send messages.

## Market review

Public product pages reviewed on 20 December 2026. These are advertised
capabilities, and plans and availability can change.

| Product | Advertised features | Workspace response |
| --- | --- | --- |
| [Teal](https://www.tealhq.com/tools) | Resume and letter tools, job and interview tracking, company tracking, interview practice | Local resume and letter drafts, interview notes and pipeline. Company tracking and interactive interview coaching remain open. |
| [Huntr](https://huntr.co/product/job-tracker) | Kanban, contacts, activity history, documents and interview scheduling | Status filters, per-role kit and calendar export. Contacts, activity timeline and a board remain open. |
| [Simplify](https://simplify.jobs/faq) | Job matches, tracker, autofill and resume tools | Search, tracking and resume tools are available. Browser autofill remains open. |
| [Jobscan](https://www.jobscan.co/autopilot) | Matching, resume optimization, tracking and application assistance | Detected skill coverage and source-linked comparisons are available. No ATS pass prediction or automatic submission. |
| [LinkedIn](https://www.linkedin.com/help/linkedin/answer/a511279/job-alerts-on-linkedin?lang=en) | Daily or weekly alerts through email and notifications | In-workspace saved-search matches are available. Scheduled delivery remains open. |

## Next priorities

1. Add a per-application activity timeline, follow-up due dates and contact
   records with clear deletion controls.
2. [Private workspace backup and restore](WORKSPACE-BACKUP.md) now supports
   a reviewed local JSON download and replacement of the current workspace.
3. Explore opt-in notifications with a delivery service and consent controls.
   Background delivery has infrastructure and privacy costs.
4. Evaluate a narrowly permissioned browser extension for user-reviewed
   autofill. Never submit forms automatically or infer sensitive answers.
5. Validate workflows with consenting job seekers and improve source coverage
   where reuse terms permit. Human outcomes remain unmeasured.

## Verification

Run `npm test`, `npm run build` and
`node scripts/workspace-tools-check.mjs` against a preview server. Set
`APP_URL` and, for a fixed snapshot, `TEST_REFERENCE_TIME`. CI also checks
keyboard flows, mobile layouts and automated accessibility.

## Application activity

Open Activity and follow-up from Applications, or use the same panel in the
application kit. Save a follow-up date, next action and optional contact
details. Follow-ups due today or earlier can be filtered in Applications.
Status changes and follow-up edits are recorded in the local timeline.
Users can add and remove notes. Closed applications are excluded from the
due count. Existing applications start with their next recorded change.

Contacts, notes and dates stay in browser storage. No messages are sent and
no background reminders run. Removing an application removes its activity
with it. The existing undo control can restore a recently removed application.

## Next actions

Applications shows one next action per open application. The queue orders overdue
and today’s follow-ups first, then recently observed listing changes, preparation,
interview preparation, upcoming follow-ups and unscheduled follow-ups. Closed
applications are excluded. Open moves focus to the relevant activity, listing
review or application kit control. This is a scheduling aid based on local status
and observed changes. It does not infer deadlines, vacancy status or hiring odds.
