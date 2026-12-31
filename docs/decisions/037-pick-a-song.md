# 037: Pick a song for the fireworks (2026-12-30)

- **Asked by the customer:** "All That I Am" and "Integrity in Me", next to the overture. The owner says we have permission to use them, and that they were made with AI.
- **Picked at the top of the shop,** free, and kept for each player. Tapping a song also plays it, so children can choose by ear.
- **67 seconds of each song,** the same length as the overture, so the end lands with the finale and the download stays small (1 MB each). "All That I Am" is its second chorus. "Integrity in Me" is its last chorus and real ending.
- **Every beat has its own time** (`beats.js`), because these recordings speed up and slow down a little. The ball, drum, windows and notes follow it.
- **Slow beats:** about 55 and 70 a minute. With the quick ones, almost any tap would count as on the beat.
- **No cannons:** every fourth beat is gold instead, and says "Big beat!".
- **No stars for the tune:** a sung tune cannot be measured well enough from a recording.
- Turn off with `songPicker` in `flags.js`. To add a song, add it to `scripts/cut_songs.py` and to `songs` in `music.js`.
