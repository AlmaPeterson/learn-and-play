// What the firework song is doing at each moment, so pops can play along. No sound here.
// It must match scripts/make_song.py: the speed, and the chords of each bar.
export const BEAT = 60 / 98; // seconds
const PULSE = BEAT / 4; // chains pop on these

// Notes as steps above C. Each bar has 4 beats, shared by its chords.
const EB = [3, 7, 10], FM = [5, 8, 0], AB = [8, 0, 3], BB = [10, 2, 5], CM = [0, 3, 7], OPEN = [5, 0];
const theme = [[EB], [EB], [FM], [EB]];
const finale = [[EB], [EB], [FM, BB], [EB, CM], [AB, BB], [EB]];
const higher = (bars) => bars.map((bar) => bar.map((chord) => chord.map((n) => (n + 2) % 12)));
const bars = [[BB], ...theme, ...theme, ...finale, [OPEN], ...higher([...theme, ...finale])];

export function chordAt(place) {
  const beat = Math.max(0, place / BEAT);
  const bar = bars[Math.floor(beat / 4)];
  if (!bar) return bars.at(-1)[0]; // the last chord rings on
  return bar[Math.floor((beat % 4) / (4 / bar.length))];
}

// A note that fits the song now. Higher steps climb the chord, then come back down.
export function noteFor(place, step) {
  const chord = chordAt(place);
  const keys = [];
  for (let key = 70; key <= 94; key++) if (chord.includes(key % 12)) keys.push(key);
  const turn = 2 * (keys.length - 1);
  const at = step % turn;
  return keys[Math.min(at, turn - at)];
}

// Seconds to wait, at least this long, so that something happens in time with the song.
export const waitForPulse = (place, atLeast) => Math.ceil((place + atLeast) / PULSE - 1e-6) * PULSE - place;
