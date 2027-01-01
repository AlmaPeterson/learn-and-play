# Learn & Play

Learning games for children on iPads, in one app that works without internet. Finishing 3 levels, in any game, earns a minute of fireworks to play now or save. Each child picks their name first, and has their own progress, coins and playtime.
Owner: Alma Peterson. Purpose and scope: [docs/brief.md](docs/brief.md).

- **Letter Pop:** pick capital or small letters, then tap every A in five little games (balloons, popcorn, fish, stars and eggs), then every B, up to Z. Finishing all 26 starts a letter party.
- **Alphabet Animals:** learn three letters at a time with an animal for each. One mistake goes back to A B C.
- **Word Match:** pick one of 31 categories, such as fruits, toys, weather and the 50 states, match its words to pictures, and hear each word. Finished categories turn green with a check mark. Mistakes cost hearts, perfect rounds earn them. When all are done, a picture from each climbs into a rocket and flies to space.
- **Level Reading:** match words to pictures, from short vowels to five-part words. A grown-up says which level to play. The page for grown-ups, on the first screen, shows each child's speed and missed words. Five words earn a star, and five stars a minute of fireworks. Its 8 levels follow the pages of the Victory Drill Book, with the words that can be pictured.
- **Special Sounds Spelling:** see and hear a word, then drag its letters into order. Five words for each of 18 sounds (br, spl, squ...), and a minute of fireworks after each sound.
- **Sight Words:** drag three words into their sentences, hear them read, then spell the words and hear them sounded out. The first 100 sight words in 34 sets, easy ones first. Every 3 sets (9 words) earn a minute of fireworks.
- **Victory Spelling:** every page of the Victory Drill Book, 52 pages in 8 levels. See and hear a word, with a picture or a sentence, then put its letters in order. Five words earn a minute of fireworks.

## Run and test
Needs Node 22+ and Python 3. There is nothing to install.

    npm start    # play at http://localhost:8082
    npm test
    npm run check    # plays Level Reading in a real browser (needs chromium)
    npm run check-offline    # loses saved files in a real browser and checks that they come back, and that updates download only what changed
    npm run check-victory    # plays Victory Spelling and the end of Word Match
    npm run check-pop    # plays Letter Pop
    npm run check-press    # holds and slides fingers on buttons in a real browser
    npm run build    # after ANY change in public/: refreshes the reading and drill words and the offline file list

To try things without playing through, add `?test` to the address for buttons that skip a level and add minutes or coins. Nothing is saved.

## Change it
- Add a game: [docs/new-game-guide.md](docs/new-game-guide.md)
- Words and levels: `public/games/words/words.js`. Animals: `public/games/letters/letters.js`. Spelling words: `public/games/spelling/sounds.js`. Sight words and sentences: `public/games/sight/sentences.js` (record new ones with `scripts/make_sight_voice.py`), and how each is sounded out: `public/games/sight/sounds.js` (`scripts/make_sight_sounds.py` made the extra sounds)
- Reading words: `words/our-words.txt`. `python3 words/make-page.py` makes a page to print and check. A new word needs a picture (`scripts/draw_reading_art.py`) and a recording (`scripts/make_reading_voice.py`; `make_reading_sounds.py` made sh, ch and th); `npm test` says what is missing
- Drill book words, for Victory Spelling and Level Reading: `words/drill-pages.txt`. A word with a picture (`scripts/draw_drill_art.py`) is in both games, one with a sentence only in Victory Spelling. `scripts/make_drill_voice.py` records what is missing, for Word Match too
- Voice: replace any `public/voice/word-cat.mp3` or `sound-a.mp3` with your own recording of the same name
- Rules: `rules.js` in each game's folder
- Levels per minute of playtime, prices and coins: `public/fireworks/sky.js`
- Turn features or whole games off: `public/flags.js`

## Put it on an iPad (needs Wi-Fi once)
Address: https://almapeterson.github.io/learn-and-play/ (published from `main` when tests pass)
1. Open the address in Safari. Tap Share, then Add to Home Screen.
2. While still on Wi-Fi, open it **from the new icon** and wait for "Ready to play without internet".
3. Turn on airplane mode and open it again to check.

## On an Android phone or tablet
Open the address in Chrome, then menu > Add to Home screen, and play from that icon. The first touch hides the browser bar and the phone's buttons. Swiping from the edge still brings the buttons back for a moment: that is how a grown-up leaves.

To lock a child in completely, use the device's own lock: **app pinning** on Android (Settings > Security), or **Guided Access** on iPad and iPhone (Settings > Accessibility). A web app cannot do that by itself.

To update, tap **Check for updates** on the home screen. Only the files that changed are downloaded, and the button shows how far the update is. To roll back, publish the earlier commit.

## How it fits together
`app.js` is the home screen and what happens around a game. `core/` has what games share: the tap-and-drag board, spelling a word, sounds, messages, saving and offline play. Each folder in `games/` is one game, listed in `games/index.js`. `fireworks/` is everything about playtime: the firework game, shop, coins, saved minutes, styles, pictures and songs. `sw.js` saves every file listed in the generated `precache.js`.

## Credits
- Song: our own short arrangement of the end of the 1812 Overture by Tchaikovsky (public domain), performed by `scripts/make_song.py` with the MuseScore General instruments (MIT, see `public/fireworks/audio/LICENSE.txt`).
- "All That I Am" (from Anna Caroleena) and "Integrity in Me" (from Andy Gustafson, lyrics by Hyrum Keddington): made with AI, used with permission. Cut by `scripts/cut_songs.py`.
- "The Battle Is the Lord's", "Keep Me Worthy of Forever", "Steady in the Storm", "Nebuchadnezzar Falls" and "I Give My All" (from Anna Caroleena): used with permission. Cut by `scripts/cut_songs.py`.
- "This Little Light of Mine": recorded by Listener Kids, used with permission (the song itself is traditional). Cut by `scripts/cut_songs.py`.
- The words of the Victory Drill Book pages are used at the owner's request (see `docs/decisions/041-victory-drill-pages.md`). The pictures and sentences are not from the book.
- Letter sounds: [Letter Sounds](https://github.com/bblodget/Letter_Sounds) by Bob and Brandon Blodget (GPL 3.0, see `public/voice/LICENSE.txt`). The E sound, letter names, words and sentences were made with Kokoro (Apache 2.0), voice "Michael".
- Pictures: many are our own (`scripts/draw_word_art.py`, `scripts/draw_letter_art.py`, parts of `scripts/draw_category_art.py` and `scripts/draw_drill_art.py`). Others by [OpenMoji](https://openmoji.org), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The Special Sounds Spelling and Level Reading pictures combine and change OpenMoji pictures (`scripts/draw_spelling_art.py`, `scripts/draw_reading_art.py`), and so do many newer Word Match and drill book pictures. They are under the same license.
- State shapes: US Census Bureau (public domain), from [us-atlas](https://github.com/topojson/us-atlas) (ISC), drawn by `scripts/draw_state_art.py`.
- The superhero characters belong to Marvel and DC; this is a free fan-made learning app, not connected to them.
