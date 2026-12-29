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

// Rings close in on a thing and touch it on the beat. All in beats, except early and late, in seconds.
export const ringRules = { every: 2, first: 4, last: 102, early: 0.22, late: 0.25 };
// When the recording's cannons fire.
const shots = [0, 2, 4, 6, 8, 11, 12, 14, 16, 18, 20, 21, 22];
export const cannons = new Set([...shots.map((b) => 36 + b), 60, ...shots.map((b) => 80 + b)]);
// The beat the next ring closes on, or null near the end of the song.
export function nextRing(place) {
  const { every, first, last } = ringRules;
  const beat = Math.max(first, (Math.floor(place / BEAT / every + 1e-6) + 1) * every);
  return beat > last ? null : beat;
}
export const secondsTo = (beat, place) => beat * BEAT - place;
// Was a tap now close enough? A little early or late still counts.
export const onBeat = (beat, place) => secondsTo(beat, place) <= ringRules.early && secondsTo(beat, place) >= -ringRules.late;
