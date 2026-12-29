# Guide for new games

What the current games taught us. Update this whenever a decision should apply to every game.

## Rules for every game
**Playing**
- Tapping and dragging both work. Small finger slips count as taps.
- "Keep going" returns to where the child was, and leaving cannot be used to gain anything.
- Never two fair answers in one round. Position and color never give the answer away.
- Fits an iPad and a phone, both upright and sideways.

**Kindness**
- The wrong sound is soft and low. Say "try again", never scold.
- If a mistake costs a lot, show the right answer and let the child practice first.
- Finishing never feels like losing. Being sent to Level 1 after winning upset children.
- Nothing gets hurt: animals fly away.

**Words, pictures and sound**
- Show whole words, not first letters or short forms (hamburger, airplane). Teaching letters is the exception.
- Never rely on color or sound alone; add a mark or words. Respect Reduce Motion.
- Letters say their sound, not their name, and it matches the start of the picture's name.
- The owner picks voices by ear from a listening page.

**Rewards (the app does these)**
- Coins for right answers, confetti and a ta-da for each level, and a minute of playtime every 3 levels in any game.
- Finishing the whole game adds an extra minute.
- Levels should take about as long as in the other games (6 to 10 matches), so playtime is fair.

**Rights and safety**
- Art and sounds must be free to use, credited in the README. No worksheet pictures.
- Turn off `superheroLevel` before selling or promoting the app.
- No accounts, tracking, ads, or anything loaded from the internet while playing.

## Adding a game
1. Make `public/games/NAME/` with `rules.js` (no screen code), the content, and `game.js`. Copy `letters/` as a start.
2. `game.js` exports: `id`, `name`, `image`, `color`, `progress()`, `record()`, `start(app, fresh)`, `leave()`, `skipLevel()`.
3. Use `core/`: `board.js` (tap and drag), `ui.js`, `feedback.js` (sounds), `storage.js` (saving).
4. The app gives the game:
   - `rightAnswer(tile)` pays the coins.
   - `finishLevel(won)` counts the level. Call it as soon as the level is passed and saved.
   - `celebrate({ title, text, image, next, earned, won })` shows the message and playtime choice.
   - `message(...)` shows any other message.
5. Put pictures in `public/art/NAME/`. Add a flag in `flags.js` and the game to `games/index.js`.
6. Test the rules, that every picture exists, and that a round is always fair. Add a decision note.
