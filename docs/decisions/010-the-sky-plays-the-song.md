# 010: The sky plays the song (2026-12-29)

- **Owner's idea:** every note of every instrument adds something to the screen. The song has 4,682 notes, about 73 a second, so only the easiest parts to notice are shown, behind the fireworks.
- **Tune:** a small star for each note, higher for higher notes. It shows faintly one beat early (the owner's choice) and lights up as the note sounds. Stars are only to look at.
- **Drums:** different windows in the town light up on every beat. In space there is no town, so only the stars show.
- **Rings (changes 009)** now close on the long note that ends a line of the tune, and on the cannons, instead of every second beat. Long gaps are filled on drum beats. They still come 2 or 3 beats apart, and show two beats early, because one beat (0.6 seconds) is too quick for a young child to tap.
- **If the song changes,** the lines in `public/fireworks/music.js` must match `scripts/make_song.py`. A test checks them.
- Turn off with `skySong` in `flags.js`. Next, if children like it: bells, violins and bass.
