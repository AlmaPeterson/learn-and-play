# 021: The fireworks live in one folder (2026-12-30)

- **Owner's request.** The private reading app will use the same fireworks, so an update here reaches both.
- **`public/fireworks/` now has all of it:** the game, shop, coins, saved minutes, their screens, styles, pictures and song. Nothing about playing changed, and saved coins and minutes stay.
- **An app imports only `fireworks/index.js`,** loads `fireworks/style.css`, and calls `setUpFireworks()`.
- **It uses four files from outside:** `flags.js`, `core/feedback.js`, `core/storage.js` and `core/ui.js`. A test fails if that list grows.
- **This is the only original.** Other apps copy the folder when they are published. They never change their copy, and nothing from them comes back here.
- Sight Words has its own copy of the bird picture, so it does not depend on this folder.
