# Private workspace backup

Open **Sign in / Account** or **Account settings**, then select **Download
workspace backup**. The JSON contains the current browser workspace's profile,
saved applications, resume versions, planning settings, kits, searches,
scenarios, practice data and listing signal reviews. It excludes account credentials, session cookies,
the job index and other accounts' workspaces.

The file is unencrypted and can contain contact details and private notes.
Store it securely. No backup contents are sent to the server.

To restore, close other Job Match Lab tabs, open the same section and choose
the JSON file. Review the counts, then explicitly replace the current workspace.
Download its existing backup first if you need to keep it. The page reloads
after a successful restore. Account sign-in and server profile settings remain
unchanged.

Version 1 accepts files up to 4 MB. Invalid files are rejected before writing.
Exports use readable formatting when possible and switch to compact JSON if
formatting alone would exceed the limit. The limit is measured in UTF-8 bytes.
Resume version selections and wording overrides must reference existing bullets.
Alternate listing observations must have valid link and metadata fields.
Earlier version 1 backups without listing reviews restore with an empty review store.
Storage failures trigger rollback of completed writes, with an error if recovery
also fails. Browser storage availability and quota can vary.

When another tab changes a workspace key, the current tab detects the
conflict and avoids overwriting the stored value. Download a backup from the
current tab before explicitly reloading the saved workspace. Browser storage
has no atomic compare-and-swap, so simultaneous writes can still race.

Practice imports validate answer ranges, unique question IDs and option orders.
An active bank session from a release with changed or removed questions cannot
be resumed. The question bank explains the issue and offers a confirmed discard.

Run `npm test` and `node scripts/workspace-backup-check.mjs` against a
production preview to verify the local round trip.

## Accessibility checks

The backup file field has a description of the format and size limit. A valid
import moves focus to the named review heading. Cancel returns focus to the
file field. Status messages are exposed through a live status region.

`node scripts/workspace-backup-check.mjs` checks the review region, keyboard
activation, focus restoration, invalid input, and the restore round trip.
The test supplies the file through Playwright. It does not operate the OS
file picker or verify spoken output.

For a spoken check on Windows, start Narrator, open the account dialog, and
tab to the backup controls. Choose a test backup, check that the review heading
and replacement warning are announced, then cancel and verify focus returns
to the file field. Repeat with an invalid file and check the error is spoken.
Use a disposable browser workspace before testing replacement. Stop Narrator
afterward with Windows + Control + Enter.
