# 024: Lost offline files come back (2026-12-30)

The owner was playing Alphabet Animals without internet when the animal pictures stopped showing. They came back after checking for updates with internet. The likely cause, not proven: the browser had deleted saved files, and nothing noticed.

- **Every time the app opens, and when the internet comes back, it checks that every file is saved** and downloads the missing ones again.
- **"Ready to play without internet" is only shown when that is true.** Before, it was shown without looking.
- **The app asks the browser to keep its files.** The browser may say no, so the check is still needed.
- **Two versions are never mixed.** If the website has a newer version, the missing files come with the update.
- `npm run check-offline` tests this in a real browser.
