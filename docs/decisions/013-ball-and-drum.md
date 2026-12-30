# 013: A ball on a drum keeps the beat (2026-12-30)

- **Owner's idea:** a steady beat you can see, and more coins for a pop right on it. The special beats before (011) came unevenly, so nobody could tell when they were.
- **A ball lands on a drum** at the bottom of the screen on every beat of the song, in every zone (the owner chose the ball and drum, and every beat). Seeing it fall shows when the beat is about to come.
- **Everything in the sky** gives a small bump on the same beat. The glow is gone: on every beat it would be tiring. With Reduce Motion only the ball moves.
- **One rule:** any pop on the beat pays double. There is no limit to one for each beat, and it no longer hits twice as hard. A tap that does not finish off a big thing gets nothing extra.
- **How close:** 0.12 seconds early to 0.15 late. Beats are 0.6 seconds apart, so random tapping counts about 4 times in 10. The old, wider limits would have counted 3 in 4. If it is too hard for young children, use every second beat rather than wider limits.
- **Cannons** turn the ball and drum gold, and a pop then makes a bigger explosion.
- No song, no drum. Turn off with `beatBonus` in `flags.js`. Numbers: `beatRules` in `public/fireworks/music.js`.
