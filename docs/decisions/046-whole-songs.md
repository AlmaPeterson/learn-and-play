# 046: Whole songs (2027-01-01)

- **Owner's idea.** Every recorded song is now kept whole. Only the Cannon Song, which we made for one minute, is not.
- **"All That I Am" now ends with its real ending,** the "Amen" at 6:01. Its minute used to be the second chorus.
- **The music starts partway in and always ends with the finale.** A turn of one minute sounds as before. A turn of three plays the last three minutes instead of the same minute three times.
- **Not from the beginning:** most turns are one minute, so children would only hear the quiet openings.
- **A tablet only holds the minutes it plays** (`public/fireworks/part.js`), because a whole song takes over 100 MB of memory. Never more than 3 minutes at once: in longer turns those repeat.
- **In the shop** a song plays the part that the turn will have.
- The download grew by about 26 MB. To make a song whole, add `full=True` to it in `scripts/cut_songs.py`.
