# 034: Updates download only what changed (2026-12-30)

Every update downloaded the whole app again, 9 MB, even for one new picture.

- **Owner's choice:** an update downloads only the files that changed.
- **The build lists a fingerprint of every file.** An update compares it with the file that is really saved on the iPad, and copies the file if it is the same. So it also works for the first update after this one, and a damaged file is downloaded again.
- **Still all or nothing.** If one file fails, the old version stays in use.
- **The progress bar counts copied and downloaded files,** because copying takes a few seconds too and the bar should not look stuck.
- `npm run check-offline` changes one picture and checks that no other file is downloaded.
