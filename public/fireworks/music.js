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

// The tune, as [note, beats]. 0 is a rest. The same lines are in make_song.py.
const run = (...keys) => keys.map((key) => [key, 0.25]);
const gallop = (key) => [[0, 0.25], [key, 0.125], [key, 0.125]];
const CALL = [...gallop(70), ...run(75, 77, 79, 77, 75, 77), [79, 0.5], [75, 0.5], [75, 1]];
const ANSWER = [...gallop(72), ...run(77, 79, 77, 72, 68, 72, 77, 72, 68, 72), [77, 1]];
const REPLY = [...gallop(70), ...run(75, 77, 75, 70, 67, 70, 75, 70, 67, 70), [75, 1]];
const CLIMB = run(72, 74, 75, 77, 75, 74, 72, 75, 74, 75, 77, 79, 80, 79, 77, 74);
const END = [[75, 1], [75, 0.5], [79, 0.5], [87, 2]];
const RISE = run(58, 60, 62, 63, 65, 67, 68, 70, 72, 74, 75, 77, 79, 80, 82);
export const lines = { CALL, ANSWER, REPLY, CLIMB, END };
const themeLines = [CALL, CALL, ANSWER, REPLY], finaleLines = [CALL, CALL, ANSWER, REPLY, CLIMB, END];

// Every note of the tune: { at, beats, key }, with main for the long note that ends a line.
export const tune = [];
function addLines(start, list, shift = 0) {
  list.forEach((line, i) => {
    let at = start + i * 4;
    const longest = Math.max(...line.map(([, beats]) => beats));
    for (const [key, beats] of line) {
      const main = beats === longest && beats >= 1 && at + beats === start + i * 4 + 4;
      if (key) tune.push({ at, beats, key: key + shift, main });
      at += beats;
    }
  });
}
addLines(0, [RISE]);
addLines(4, themeLines);
addLines(20, themeLines);
addLines(36, finaleLines);
addLines(64, themeLines, 2);
addLines(80, finaleLines, 2);

// The notes to show now: from one beat before they sound until they have faded.
// age is in beats: below 0 it is still coming.
export const SHOW_AHEAD = 1;
export function notesAt(place) {
  const beat = place / BEAT;
  return tune.filter((n) => n.at - beat <= SHOW_AHEAD && beat - n.at < n.beats + 0.75)
    .map((n) => ({ ...n, age: beat - n.at, left: 1 - Math.max(0, beat - n.at) / (n.beats + 0.75) }));
}

// How bright a window in the town is, 0 to 1. The drums light different windows on every beat.
export function windowLight(place, building, row) {
  const beat = Math.floor(place / BEAT);
  const mix = Math.sin(beat * 12.9 + building * 78.2 + row * 37.7) * 43758.5;
  if (mix - Math.floor(mix) > (beat % 2 ? 0.6 : 0.4)) return 0; // more on the snare drum
  return 1 - 0.7 * (place / BEAT - beat);
}

// How close to a beat a pop must be to earn more, in seconds. Beats are 0.6 seconds apart,
// so with much more than this, tapping without listening would nearly always count.
export const beatRules = { early: 0.12, late: 0.15 };
// When the recording's cannons fire.
const shots = [0, 2, 4, 6, 8, 11, 12, 14, 16, 18, 20, 21, 22];
export const cannons = new Set([...shots.map((b) => 36 + b), 60, ...shots.map((b) => 80 + b)]);
// The beat that a pop now is in time with, or null.
export function beatNow(place) {
  const beat = Math.round(place / BEAT), off = place - beat * BEAT;
  return off >= -beatRules.early && off <= beatRules.late ? beat : null;
}

// The next beat to hear, and the seconds until it. After the last one, the song starts again at beat 0.
export function nextBeat(place, length) {
  const beat = Math.max(0, Math.ceil(place / BEAT - 1e-6)), at = beat * BEAT;
  return at < length ? { beat, wait: Math.max(0, at - place) } : { beat: 0, wait: length - place };
}

// The steady beat to look at. high: the ball, from 0 on the drum to 1 at the top. It lands on every beat.
// size: how much everything bumps, 1 on the beat. gold: a cannon fires on the closest beat.
const RISE_TIME = 0.12, SETTLE = 0.2; // seconds
export function beatAt(place) {
  const beats = place / BEAT, part = beats - Math.floor(beats);
  const since = part * BEAT, left = BEAT - since;
  const size = Math.max(0, 1 - since / SETTLE, left < RISE_TIME ? (1 - left / RISE_TIME) ** 2 : 0);
  return { high: 4 * part * (1 - part), size, gold: cannons.has(Math.round(beats)) };
}
