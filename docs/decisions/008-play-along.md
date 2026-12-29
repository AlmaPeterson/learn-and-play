# 008: Play along with the song, and slower things (2026-12-29)

- **Owner's requests:** the song half as loud, a feeling of playing it, and things that are easier for children to tap.
- **Song volume** went from 0.55 to 0.18, which should sound about half as loud (`SONG_VOLUME` in `song.js`).
- **Pops play notes** from the chord the song is on, so even a tap off the beat sounds right. Chains climb higher. The old coin sound is used only when the song is not playing.
- **Notes a little quieter** (0.17 to 0.11, `NOTE_VOLUME` in `song.js`), after the owner heard them with the quieter song.
- **Chains pop in time:** each explosion waits for the next quarter of a beat, at most about a quarter of a second. A tap itself always answers at once.
- **Things fly about 20% slower:** `pace` in `sky.js` went from 1.9 to 1.5.
- **If the song changes,** `public/fireworks/music.js` must match the speed and chords in `scripts/make_song.py`.
- **Next, if children like it:** rings that close in on the beat, with bonus coins and no penalty for missing.
