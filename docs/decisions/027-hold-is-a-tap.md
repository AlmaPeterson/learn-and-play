# 027: Holding a button counts as a tap (2026-12-30)

- **Owner's request:** children often hold a button instead of tapping it. Browsers ignore a long press, so nothing happened.
- **Any press counts when the finger is lifted**, however long it was, also if it slid up to 24 pixels off the button or another hand is on the screen. The button gets darker while it is held.
- **On lifting, not while holding:** a hold is also how dragging a tile and scrolling start.
- Tiles start to drag after 16 pixels instead of 10, because a finger that holds wobbles more.
- **The update button becomes a progress bar** ("Updating… 42%"), counting the files that are saved. If a file fails, the old version stays, as before.
- `npm run check-press` tests the fingers and `npm run check-offline` the bar, in a real browser.
