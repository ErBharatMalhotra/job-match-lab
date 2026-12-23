# Private workspace backup

Open **Sign in / Account** or **Account settings**, then select **Download
workspace backup**. The JSON contains the current browser workspace's profile,
saved applications, resume versions, planning settings, kits, searches,
scenarios and practice data. It excludes account credentials, session cookies,
the job index and other accounts' workspaces.

The file is unencrypted and can contain contact details and private notes.
Store it securely. No backup contents are sent to the server.

To restore, close other Job Match Lab tabs, open the same section and choose
the JSON file. Review the counts, then explicitly replace the current workspace.
Download its existing backup first if you need to keep it. The page reloads
after a successful restore. Account sign-in and server profile settings remain
unchanged.

Version 1 accepts files up to 4 MB. Invalid files are rejected before writing.
Storage failures trigger rollback of completed writes, with an error if recovery
also fails. Browser storage availability and quota can vary.

Run `npm test` and `node scripts/workspace-backup-check.mjs` against a
production preview to verify the local round trip.
