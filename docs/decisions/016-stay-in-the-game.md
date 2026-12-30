# 016: Stay in the game (2026-12-30)

- **Owner's request.** Children kept pressing the phone's buttons and the browser's bar, which took them out of the game.
- **Full screen:** the first touch hides both on Android, and any touch hides them again if they come back. Opened from its icon, the app starts that way.
- **Back button:** the first press stays in the game. Pressing it twice without touching the game still leaves, because browsers do not let a page block it.
- **Not on iPad or iPhone:** sliding a finger down closes full screen there, and our games are played by dragging. The Home Screen icon already has no browser bars.
- **Same spot:** if the app closes, opening it offers "Keep going" to the same game, shop or fireworks. Alphabet Animals now keeps its matches, and a minute of fireworks goes on from the same second with its coins.
- **Not kept:** letters already placed in a half-spelled word. That word starts again.
- Turn full screen and the Back button guard off with `stayInGame` in `flags.js`.
