# Guide for new games

What the current games taught us. Update this whenever a decision should apply to every game.

## Rules for every game
**Playing**
- Tapping and dragging both work. Small finger slips count as taps.
- Children hold buttons instead of tapping. A long press, or a finger that slides a little, counts when it is lifted (`core/press.js` does this for every `<button>`).
- Children press everything at the edges of the screen. The app fills the screen, and if it closes anyway, opening it offers the same spot. So save after every right answer, not only after a level.
- "Keep going" returns to where the child was, and leaving cannot be used to gain anything.
- A game where something is picked always opens at the place to pick, without a question first. `pickerTop()` in `core/ui.js` puts a big "Keep going" and a small "Start over" above it. Starting over asks first, and never takes coins or trophies.
- Never two fair answers in one round. Position and color never give the answer away.
- Fits an iPad and a phone, both upright and sideways.

**Players**
- The app asks who is playing before anything else. Every child has their own progress, coins, playtime and fireworks.
- A game never asks who is playing. `read()` and `write()` in `core/storage.js` are always for the child who is playing now. Read in `start()`, not when the file loads.

**Kindness**
- The same mistake cannot be made twice. What was wrong goes dim, and nothing happens when it is tried again: no sound, and nothing is lost. The right answer must always stay possible.
- The wrong sound is soft and low. Say "try again", never scold.
- If a mistake costs a lot, show the right answer and let the child practice first.
- Finishing never feels like losing. Being sent to Level 1 after winning upset children.
- Nothing gets hurt: animals fly away.

**Words, pictures and sound**
- Children do not read explanations. Show it with pictures, stars or movement, and keep any instruction to one short line.
- Pictures are colorful. Body parts all have the same light skin color, not flat emoji yellow (`scripts/body_art.py`).
- Show whole words, not first letters or short forms (hamburger, airplane). Teaching letters is the exception.
- Never rely on color or sound alone; add a mark or words. Respect Reduce Motion.
- A letter says its name, then its sound, then the word ("bee, b, bear"). Leave out the word when it would give the answer away. The sound matches the start of the picture's name.
- Blends have no "uh" at the end: "brrr", not "bruh".
- Say words out loud, so children link the sound, spelling and picture. Tapping a picture says its word.
- One voice everywhere: a low male voice (Kokoro "Michael"), to go with the letter sounds. Check each word with an English speech recognizer: some voices mumble single words.
- The owner picks voices by ear.
- Before recording words, read `docs/recording-words.md`, and add what you learn.
- A word must end clearly: pat, not pa. The recognizer does not notice, so `scripts/ending.py` measures it, and `scripts/fix_endings.py` records a word again.
- Every sound connects to `output()` in `core/feedback.js`, never to `audio.destination`, so the mute button works. The background music gets softer while `core/voice.js` speaks.
- A word that cannot be pictured gets a short sentence with a line where the word belongs (`words/drill-pages.txt`).

**Rewards (the app does these)**
- Only two fingers count at once in the fireworks.
- Coins for right answers, confetti and a ta-da for each level, and a minute of playtime every 3 levels in any game.
- Finishing the whole game adds an extra minute, and something to remember: a show made of what the child learned (a letter party, a trip to space). Save the win before the show, and let it be seen again.
- Levels should take about as long as in the other games (6 to 10 matches), so playtime is fair. A much longer level can earn its own minute (`minuteEachLevel: true`).
- A game without levels can earn by right answers instead (Level Reading: 5 words fill a star, 5 stars earn a minute).

**Rights and safety**
- Art and sounds must be free to use, credited in the README. No worksheet pictures.
- Turn off `superheroLevel` before selling or promoting the app.
- Players are only a name and an animal, kept on the iPad. No online accounts, tracking, ads, or anything loaded from the internet while playing.

## Adding a game
1. Make `public/games/NAME/` with `rules.js` (no screen code), the content, and `game.js`. Copy `letters/` as a start.
2. `game.js` exports: `id`, `name`, `image`, `color`, `progress()`, `record()`, `start(app, fresh)`, `leave()`, `skipLevel()`.
3. Use `core/`: `board.js` (tap and drag to connect two columns), `drag.js` (carry a tile to a place), `speller.js` (spell a word), `ui.js`, `feedback.js` (sounds), `voice.js` (words and letters), `storage.js` (saving).
   A game that asks something first, such as what to read, sets `choosesFirst: true`. Then `start(app, fresh, pick)` gets `pick` from the home screen: show the place to pick. Its `place()` says what to go back to after the app was closed.
   A game with something to tell grown-ups about a child has `report(id)`, which returns what to show on the page for grown-ups.
4. The app gives the game:
   - `rightAnswer(tile)` pays the coins.
   - `finishLevel(won)` counts the level. Call it as soon as the level is passed and saved.
   - `celebrate({ title, text, image, next, earned, won })` shows the message and playtime choice.
   - `message(...)` shows any other message.
5. Put pictures in `public/art/NAME/`, and a recording of each word in `public/voice/word-NAME.mp3` (`scripts/make_drill_voice.py` records every missing word). Add a flag in `flags.js` and the game to `games/index.js`, where the easiest games come first.
6. Test the rules, that every picture exists, and that a round is always fair. Add a decision note.
